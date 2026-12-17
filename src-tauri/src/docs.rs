use crate::Gateway;
use tauri::State;

const SOURCE: &str = "https://docs.screeps.com/api/";
const MAX_BYTES: usize = 5 * 1024 * 1024;
pub fn permitted(url: &str) -> bool {
    url == SOURCE
        || url
            .strip_prefix("https://docs.screeps.com/api/#")
            .is_some_and(|id| {
                (1..=160).contains(&id.len())
                    && id
                        .bytes()
                        .all(|b| b.is_ascii_alphanumeric() || matches!(b, b'_' | b'.' | b'-'))
            })
}

#[tauri::command]
pub async fn api_reference(api: State<'_, Gateway>) -> Result<String, String> {
    download(&api).await
}
async fn download(api: &Gateway) -> Result<String, String> {
    let mut response = api
        .client
        .get(SOURCE)
        .header(
            "User-Agent",
            concat!("Screeps-PowerToys/", env!("CARGO_PKG_VERSION")),
        )
        .timeout(std::time::Duration::from_secs(55))
        .send()
        .await
        .map_err(|_| "network")?;
    if !response.status().is_success()
        || response
            .content_length()
            .is_some_and(|n| n > MAX_BYTES as u64)
    {
        return Err("unavailable".into());
    }
    let mut bytes = Vec::new();
    while let Some(chunk) = response.chunk().await.map_err(|_| "network")? {
        if bytes.len() + chunk.len() > MAX_BYTES {
            return Err("unavailable".into());
        }
        bytes.extend_from_slice(&chunk);
    }
    String::from_utf8(bytes).map_err(|_| "unavailable".into())
}

#[test]
fn trusted_fragments_only() {
    assert!(permitted("https://docs.screeps.com/api/#Game.cpu.getUsed"));
    assert!(!permitted("https://docs.screeps.com/api/#x?y"));
    assert!(!permitted("https://docs.screeps.com/api/other"));
}

#[test]
#[ignore = "public API reference smoke test"]
fn official_manual() {
    tauri::async_runtime::block_on(async {
        let html = download(&Gateway::new()).await.unwrap();
        assert!(html.contains("id=\"Game\"") && html.contains("id=\"Creep.moveTo\""));
    })
}
