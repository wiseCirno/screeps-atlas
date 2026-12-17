use crate::{Gateway, Reply};
use serde_json::{json, Value};
use tauri::State;

const PROJECT: &str = "https://github.com/wiseCirno/screeps-powertoys";
const LATEST: &str = "https://api.github.com/repos/wiseCirno/screeps-powertoys/releases/latest";

fn version(tag: &str) -> Option<[u32; 3]> {
    let mut parts = tag.split('.');
    let mut result = [0; 3];
    for part in &mut result {
        let s = parts.next()?;
        if !s.bytes().all(|b| b.is_ascii_digit()) {
            return None;
        }
        *part = s.parse().ok()?;
    }
    parts.next().is_none().then_some(result)
}

pub fn permitted(url: &str) -> bool {
    url == PROJECT
        || url
            .strip_prefix(PROJECT)
            .and_then(|tail| tail.strip_prefix("/releases/tag/v"))
            .and_then(version)
            .is_some()
}

fn release(info: &Value, current: &str) -> Reply {
    let tag = info["tag_name"]
        .as_str()
        .and_then(|s| s.strip_prefix('v'))
        .ok_or("unavailable")?;
    if info["draft"] != false || info["prerelease"] != false {
        return Err("unavailable".into());
    }
    let newer = version(tag).ok_or("unavailable")? > version(current).ok_or("unavailable")?;
    // Ignore any external URLs in release metadata.
    Ok(json!({"newer":newer,"version":tag,"url":format!("{PROJECT}/releases/tag/v{tag}")}))
}

#[tauri::command]
pub async fn check_update(api: State<'_, Gateway>) -> Reply {
    latest(&api).await
}
async fn latest(api: &Gateway) -> Reply {
    // Direct unauthenticated request, separate from the Screeps gateway.
    let response = api
        .client
        .get(LATEST)
        .header(
            "User-Agent",
            concat!("Screeps-PowerToys/", env!("CARGO_PKG_VERSION")),
        )
        .header("Accept", "application/vnd.github+json")
        .send()
        .await
        .map_err(|_| "network")?;
    if matches!(response.status().as_u16(), 403 | 429) {
        return Err("limited".into());
    }
    let info = response
        .error_for_status()
        .map_err(|_| "unavailable")?
        .json::<Value>()
        .await
        .map_err(|_| "unavailable")?;
    release(&info, env!("CARGO_PKG_VERSION"))
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn only_release_tags_from_this_project() {
        let mut info = json!({"tag_name":"v0.10.0","prerelease":false,"draft":false,"html_url":"https://example.com"});
        let result = release(&info, "0.9.9").unwrap();
        assert_eq!(result["newer"], true);
        assert!(permitted(result["url"].as_str().unwrap()));
        assert_eq!(release(&info, "0.10.0").unwrap()["newer"], false);
        assert_eq!(release(&info, "1.0.0").unwrap()["newer"], false);
        for suffix in [
            "-fork",
            "/releases/tag/v1.0.0?bad",
            "/releases/tag/v1.0.0/..",
            "/releases/tag/v1.0.0-rc",
        ] {
            assert!(!permitted(&format!("{PROJECT}{suffix}")));
        }
        info["prerelease"] = json!(true);
        assert!(release(&info, "0.3.4").is_err());
    }
    #[test]
    #[ignore = "public GitHub release smoke test"]
    fn public_release() {
        tauri::async_runtime::block_on(async {
            let result = latest(&Gateway::new()).await.unwrap();
            assert!(permitted(result["url"].as_str().unwrap()));
        })
    }
}
