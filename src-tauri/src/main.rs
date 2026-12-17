#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use reqwest::{redirect::Policy, Client};
use serde_json::{json, Value};
use std::{collections::HashMap, time::Duration};
use tauri::State;
use tauri_plugin_opener::OpenerExt;
use tokio::sync::Mutex;
use tokio::time::{sleep_until, Instant};

type Reply = Result<Value, String>;

struct Gateway {
    client: Client,
    session: Mutex<(u64, String)>,
    next: Mutex<Instant>,
    cooldowns: Mutex<HashMap<String, Instant>>,
}

impl Gateway {
    fn new() -> Self {
        Self {
            client: Client::builder()
                .redirect(Policy::none())
                .timeout(Duration::from_secs(25))
                .build()
                .expect("HTTP client"),
            session: Mutex::new((0, String::new())),
            next: Mutex::new(Instant::now()),
            cooldowns: Mutex::new(HashMap::new()),
        }
    }

    async fn request(&self, token: &str, path: &str, payload: Option<Value>) -> Reply {
        let endpoint = path.split('?').next().unwrap_or(path);
        if self
            .cooldowns
            .lock()
            .await
            .get(endpoint)
            .is_some_and(|t| *t > Instant::now())
        {
            return Err("limited".into());
        }
        {
            let mut next = self.next.lock().await;
            sleep_until(*next).await;
            *next = Instant::now() + Duration::from_millis(760);
        }
        let url = format!("https://screeps.com/api/{path}");
        let req = match payload {
            Some(body) => self.client.post(url).json(&body),
            None => self.client.get(url),
        };
        let res = req
            .header("X-Token", token)
            .send()
            .await
            .map_err(|_| "network")?;
        if res.status().as_u16() == 429 {
            let seconds = res
                .headers()
                .get("retry-after")
                .and_then(|v| v.to_str().ok())
                .and_then(|s| s.parse::<u64>().ok())
                .unwrap_or(60)
                .clamp(1, 86400);
            self.cooldowns.lock().await.insert(
                endpoint.into(),
                Instant::now() + Duration::from_secs(seconds),
            );
            return Err("limited".into());
        }
        if !res.status().is_success() {
            return Err(match res.status().as_u16() {
                401 | 403 => "denied",
                _ => "unavailable",
            }
            .into());
        }
        let mut data: Value = res.json().await.map_err(|_| "unavailable")?;
        if data["ok"] != 1 {
            return Err("unavailable".into());
        }
        if path == "auth/me" {
            if !data["_id"].is_string() || !data["username"].is_string() {
                return Err("denied".into());
            }
            data = json!({"id":data["_id"],"name":data["username"],"gcl":data["gcl"],
                          "cpu":data["cpu"],"credits":data["money"],"power":data["power"]});
        }
        Ok(data)
    }
}

fn room(input: &str) -> bool {
    let Some(rest) = input.strip_prefix(['E', 'W']) else {
        return false;
    };
    let Some((x, y)) = rest.split_once(['N', 'S']) else {
        return false;
    };
    [x, y]
        .iter()
        .all(|s| (1..=3).contains(&s.len()) && s.bytes().all(|b| b.is_ascii_digit()))
}

// Never accept an arbitrary endpoint, HTTP method, or request body from the view.
fn route(kind: &str, shard: &str, arg: &Value) -> Result<(String, Option<Value>), String> {
    if !shard
        .strip_prefix("shard")
        .is_some_and(|s| (1..=3).contains(&s.len()) && s.bytes().all(|c| c.is_ascii_digit()))
    {
        return Err("invalid".into());
    }
    let text = arg.as_str().unwrap_or_default();
    let path = match kind {
        "me" => "auth/me".into(),
        "shards" => "game/shards/info".into(),
        "world" => format!("game/world-size?shard={shard}"),
        "time" => format!("game/time?shard={shard}"),
        "overview" => format!("user/overview?interval=180&statName=energyHarvested&shard={shard}"),
        "objects" if room(text) => format!("game/room-objects?shard={shard}&room={text}"),
        "history" if room(text) => {
            format!("game/room-overview?shard={shard}&room={text}&interval=180")
        }
        "terrain" if room(text) => format!("game/room-terrain?shard={shard}&room={text}&encoded=1"),
        "production" => format!("user/memory?shard={shard}&path=atlas.production"),
        "recent" => format!("experimental/pvp?interval=45000&shard={shard}"),
        "map" => {
            let rooms = arg.as_array().ok_or("invalid")?;
            if rooms.is_empty()
                || rooms.len() > 2500
                || !rooms.iter().all(|x| x.as_str().is_some_and(room))
            {
                return Err("invalid".into());
            }
            return Ok((
                "game/map-stats".into(),
                Some(json!({
                    "rooms": rooms, "shard": shard, "statName": "pvpDamage180"
                })),
            ));
        }
        "ledger" => {
            let page = arg.as_u64().filter(|p| *p <= 5000).ok_or("invalid")?;
            format!("user/money-history?page={page}")
        }
        "price"
            if (1..=48).contains(&text.len())
                && text.bytes().all(|c| c.is_ascii_alphanumeric() || c == b'_') =>
        {
            format!("game/market/stats?shard={shard}&resourceType={text}")
        }
        _ => return Err("invalid".into()),
    };
    Ok((path, None))
}

#[tauri::command]
async fn login(token: String, api: State<'_, Gateway>) -> Reply {
    let token = token.trim();
    if token.is_empty() || token.len() > 2048 || !token.bytes().all(|c| c.is_ascii_graphic()) {
        return Err("denied".into());
    }
    let profile = api.request(token, "auth/me", None).await?;
    let mut session = api.session.lock().await;
    *session = (session.0 + 1, token.into());
    Ok(json!({"session":session.0,"profile":profile}))
}

#[tauri::command]
async fn logout(api: State<'_, Gateway>) -> Result<(), String> {
    let mut session = api.session.lock().await;
    *session = (session.0 + 1, String::new());
    Ok(())
}

#[tauri::command]
async fn read(
    session: u64,
    kind: String,
    shard: String,
    arg: Value,
    api: State<'_, Gateway>,
) -> Reply {
    let (id, token) = api.session.lock().await.clone();
    if session != id || token.is_empty() {
        return Err("denied".into());
    }
    let (path, body) = route(&kind, &shard, &arg)?;
    let result = api.request(&token, &path, body).await?;
    if api.session.lock().await.0 != id {
        return Err("denied".into());
    }
    Ok(result)
}

#[tauri::command]
fn visit(app: tauri::AppHandle, url: String) -> Result<(), String> {
    if !url.starts_with("https://screeps.com/a/#!/")
        || url.len() > 220
        || !url
            .bytes()
            .all(|b| b.is_ascii_alphanumeric() || b":/#!?=-_".contains(&b))
    {
        return Err("invalid".into());
    }
    app.opener()
        .open_url(url, None::<&str>)
        .map_err(|_| "unavailable".into())
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .manage(Gateway::new())
        .invoke_handler(tauri::generate_handler![login, logout, read, visit])
        .run(tauri::generate_context!())
        .expect("Desktop unavailable");
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn scoped_routes() {
        assert!(route("map", "shard1", &json!(["W0N1", "E32S30"])).is_ok());
        assert!(route("map", "shard1", &json!(["W0N1", "../"])).is_err());
        assert!(route("price", "shard2", &json!("x&token=1")).is_err());
        assert!(route("history", "shard3", &json!("E0N0"))
            .unwrap()
            .0
            .contains("shard3"));
        assert!(route("overview", "shard1&room=foo", &Value::Null).is_err());
        assert!(route("memory", "shard1", &Value::Null).is_err());
        assert!(route("deploy", "shard1", &Value::Null).is_err());
    }
    #[test]
    #[ignore = "opt-in official API smoke test"]
    fn official_profile() {
        let token = std::env::var("SCREEPS_TEST_TOKEN").expect("test token");
        tauri::async_runtime::block_on(async {
            let gateway = Gateway::new();
            let user = gateway.request(&token, "auth/me", None).await.unwrap();
            assert!(user["id"].is_string() && user.get("token").is_none());
            let info = gateway
                .request(&token, "game/shards/info", None)
                .await
                .unwrap();
            assert!(info["shards"].is_array());
        });
    }
}
