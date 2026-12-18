mod protocol;
mod server;
use crate::{Gateway, Reply};
use serde_json::{json, Value};
use std::{
    fs,
    path::{Path, PathBuf},
};
use tauri::State;

const FAIL: &str = "cacheError";
fn directory() -> Result<PathBuf, String> {
    Ok(PathBuf::from(std::env::var_os("LOCALAPPDATA").ok_or(FAIL)?)
        .join("io.github.wisecirno.screepsatlas")
        .join("mcp"))
}
fn read(dir: &Path, kind: &str) -> Value {
    let path = dir.join(format!("{kind}.json"));
    if !fs::metadata(&path).is_ok_and(|m| m.len() < 8_000_000) {
        return Value::Null;
    }
    fs::read(path)
        .ok()
        .and_then(|b| serde_json::from_slice(&b).ok())
        .unwrap_or_default()
}
fn access(dir: &Path) -> Value {
    let data = read(dir, "access");
    if data["key"].as_str().is_some_and(|v| v.len() == 64)
        && data["generation"].is_string()
        && data["owner"].is_string()
    {
        data
    } else {
        Value::Null
    }
}
fn write(dir: &Path, kind: &str, value: &Value) -> Result<(), String> {
    let bytes = serde_json::to_vec(value).map_err(|_| FAIL)?;
    if bytes.len() >= 8_000_000 {
        return Err(FAIL.into());
    }
    fs::create_dir_all(dir).map_err(|_| FAIL)?;
    let tmp = dir.join(format!("{kind}-{}.tmp", std::process::id()));
    if fs::write(&tmp, bytes)
        .and_then(|_| fs::rename(&tmp, dir.join(format!("{kind}.json"))))
        .is_err()
    {
        let _ = fs::remove_file(tmp);
        return Err(FAIL.into());
    }
    Ok(())
}
fn clear(dir: &Path) -> Result<(), String> {
    for name in ["access", "overview", "docs", "status"] {
        if let Err(e) = fs::remove_file(dir.join(format!("{name}.json"))) {
            if e.kind() != std::io::ErrorKind::NotFound {
                return Err(FAIL.into());
            }
        }
    }
    Ok(())
}
#[cfg(not(test))]
pub fn revoke() -> Result<(), String> {
    clear(&directory()?)
}
#[cfg(not(test))]
pub fn check_owner(id: &Value, remember: bool) -> Result<(), String> {
    let dir = directory()?;
    if dir.exists() && (!remember || access(&dir)["owner"] != *id) {
        clear(&dir)?
    }
    Ok(())
}

fn enable(dir: &Path, id: &Value, shard: &str) -> Result<(), String> {
    let mut random = [0u8; 48];
    getrandom::fill(&mut random).map_err(|_| FAIL)?;
    let hex: String = random.iter().map(|n| format!("{n:02x}")).collect();
    clear(dir)?;
    write(
        dir,
        "access",
        &json!({"generation":&hex[..32],"key":&hex[32..],"owner":id,"shard":shard}),
    )
}

// Only projected fields cross the process boundary. No token, messages, badge or Memory.
fn project(value: &Value, keys: &[&str]) -> Value {
    let mut out = json!({});
    for &k in keys {
        if !value[k].is_array() && !value[k].is_object() {
            out[k] = value[k].clone()
        }
    }
    out
}
fn publish(dir: &Path, auth: &Value, kind: &str, data: &Value) -> Result<(), String> {
    let at = data["at"].as_u64().ok_or("invalid")?;
    let mut snapshot = json!({"generation":auth["generation"],"at":at});
    let mut status = read(dir, "status");
    if status["generation"] != auth["generation"] {
        status = json!({"generation":auth["generation"]})
    }
    if kind == "overview"
        && (data["account"]["id"] != auth["owner"] || data["shard"] != auth["shard"])
    {
        return Err("denied".into());
    }
    // A manual sync may share an in-flight fetch with the overview or API reader.
    if status[kind].as_u64().is_some_and(|old| old >= at)
        && dir.join(format!("{kind}.json")).is_file()
    {
        return Ok(());
    }
    if kind == "overview" {
        snapshot["account"] = project(
            &data["account"],
            &[
                "name",
                "cpu",
                "credits",
                "power",
                "gcl",
                "pixel",
                "cpuUnlock",
                "accessKey",
                "unlimitedKeys",
                "at",
            ],
        );
        let rooms = data["rooms"].as_array().ok_or("invalid")?;
        snapshot["rooms"] = Value::Array(
            rooms
                .iter()
                .map(|room| {
                    let mut value = project(
                        room,
                        &[
                            "name",
                            "home",
                            "level",
                            "energy",
                            "mineral",
                            "shield",
                            "creeps",
                            "progress",
                            "goal",
                            "powerStock",
                            "powerBuffer",
                            "sites",
                            "spawns",
                            "labs",
                            "factories",
                            "powerSpawns",
                        ],
                    );
                    if let Some(stock) = room["stock"].as_object() {
                        value["stock"] = json!({});
                        for (key, n) in stock.iter().filter(|(_, v)| v.is_u64()) {
                            value["stock"][key] = n.clone()
                        }
                    }
                    value
                })
                .collect(),
        );
        snapshot["shard"] = auth["shard"].clone();
        snapshot["tick"] = json!(data["tick"].as_u64());
        snapshot["partial"] = json!(data["partial"] == true);
        status["roomCount"] = json!(rooms.len());
    } else {
        let docs = data["items"]
            .as_array()
            .filter(|a| !a.is_empty())
            .ok_or("invalid")?;
        snapshot["items"] = Value::Array(
            docs.iter()
                .map(|d| project(d, &["id", "args", "type", "cpu", "deprecated", "text"]))
                .collect(),
        );
        status["entries"] = json!(docs.len());
    }
    status[kind] = json!(at);
    write(dir, kind, &snapshot)?;
    write(dir, "status", &status)
}

fn script(dir: &Path, exe: &Path, action: &str) -> String {
    let quote = |p: &Path| p.to_string_lossy().replace('\'', "''");
    format!(
        "& {{\n{}\n}} -Action {} -Source '{}' -Data '{}'",
        include_str!("../../../scripts/mcp-service.ps1"),
        action,
        quote(exe),
        quote(dir)
    )
}

#[tauri::command]
pub async fn mcp_control(
    api: State<'_, Gateway>,
    session: u64,
    action: String,
    shard: String,
    data: Option<Value>,
) -> Reply {
    let state = api.session.lock().await;
    if state.id != session || state.token.is_empty() {
        return Err("denied".into());
    }
    let dir = directory()?;
    let exe = std::env::current_exe().map_err(|_| FAIL)?;
    let owner = &state.profile["id"];
    let mut auth = access(&dir);
    let enabled = !auth.is_null() && auth["owner"] == *owner;
    match action.as_str() {
        "enable" if !enabled && state.remember && owner.is_string() => {
            enable(&dir, owner, &shard)?;
            auth = access(&dir);
        }
        "disable" => {
            clear(&dir)?;
            auth = Value::Null;
        }
        "preview" if enabled => {
            return protocol::respond(
                &dir,
                json!({"jsonrpc":"2.0","id":1,"method":"tools/call","params":data}),
                &auth,
            )
            .ok_or("invalid".into())
        }
        "key" if enabled => return Ok(auth["key"].clone()),
        "install" if enabled => return Ok(json!(script(&dir, &exe, "Install"))),
        "remove" => return Ok(json!(script(&dir, &exe, "Remove"))),
        "overview" | "docs" if enabled => {
            publish(&dir, &auth, &action, data.as_ref().ok_or("invalid")?)?;
            return Ok(Value::Bool(true));
        }
        "status" => {}
        "overview" | "docs" => return Ok(Value::Bool(false)),
        _ => return Err("denied".into()),
    }
    let mut result = json!({"enabled":false,"path":exe,"directory":dir,"service":server::status(),"url":server::URL});
    if !auth.is_null() && auth["owner"] == *owner {
        result["enabled"] = json!(true);
        result["shard"] = auth["shard"].clone();
        let status = read(&dir, "status");
        if status["generation"] == auth["generation"] {
            result["snapshot"] = project(&status, &["overview", "docs", "roomCount", "entries"]);
        }
    }
    Ok(result)
}

pub fn command_line() -> bool {
    let mut args = std::env::args_os().skip(1);
    let Some(mode) = args.next() else {
        return false;
    };
    let mode = mode.to_string_lossy();
    if !matches!(
        mode.as_ref(),
        "--mcp-stdio" | "--mcp-http" | "--mcp-service"
    ) {
        return false;
    }
    let dir = if args.next().is_some_and(|k| k == "--data") {
        args.next().map(PathBuf::from).filter(|p| p.is_absolute())
    } else if mode == "--mcp-service" {
        None
    } else {
        directory().ok()
    };
    if let Some(dir) = dir {
        match mode.as_ref() {
            "--mcp-stdio" => {
                let _ = protocol::stdio(&dir);
            }
            "--mcp-http" => {
                let _ = server::run(dir, None);
            }
            _ => server::dispatch(dir),
        }
    }
    true
}

#[cfg(test)]
mod tests;
