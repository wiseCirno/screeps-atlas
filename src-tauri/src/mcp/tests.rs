use super::*;
use std::sync::atomic::{AtomicU64, Ordering};

struct Fixture(PathBuf);
impl Fixture {
    fn new() -> Self {
        static NUMBER: AtomicU64 = AtomicU64::new(0);
        let dir = std::env::temp_dir().join(format!(
            "powertoys-test-{}-{}",
            std::process::id(),
            NUMBER.fetch_add(1, Ordering::Relaxed)
        ));
        fs::create_dir(&dir).unwrap();
        enable(&dir, &json!("synthetic"), "shard2").unwrap();
        Self(dir)
    }
}
impl Drop for Fixture {
    fn drop(&mut self) {
        clear(&self.0).unwrap();
        fs::remove_dir(&self.0).unwrap()
    }
}
fn call(dir: &Path, auth: &Value, name: &str, args: Value) -> Value {
    let req = json!({"jsonrpc":"2.0","method":"tools/call","id":9,"params":{"name":name,"arguments":args}});
    protocol::respond(dir, req, auth).unwrap()
}
fn result(reply: &Value) -> Value {
    assert_eq!(reply["result"]["isError"], false);
    serde_json::from_str(reply["result"]["content"][0]["text"].as_str().unwrap()).unwrap()
}

#[test]
fn scoped_snapshot_rejects_mismatches_and_revokes_live_clients() {
    let fixture = Fixture::new();
    let dir = &fixture.0;
    let auth = access(dir);
    let mut data = json!({"at":123,"shard":"shard2","account":{"id":"synthetic","name":"Test","credits":4,"token":"private"},"rooms":[
        {"name":"E1S2","stock":{"energy":100},"memory":"private"},{"name":"W1N2","stock":{"energy":30}},{"name":"E2S1","home":false}]});
    publish(dir, &auth, "overview", &data).unwrap();
    assert!(!read(dir, "overview").to_string().contains("private"));
    data["shard"] = json!("shard1");
    assert!(publish(dir, &auth, "overview", &data).is_err());
    data["shard"] = json!("shard2");
    data["account"]["id"] = json!("another");
    assert!(publish(dir, &auth, "overview", &data).is_err());
    let balance = result(&call(dir, &auth, "account_summary", json!({})));
    assert_eq!(balance["account"]["credits"], 4);
    assert_eq!(balance["snapshotUnixMs"], 123);
    assert_eq!(
        result(&call(dir, &auth, "list_rooms", json!({})))["rooms"]
            .as_array()
            .unwrap()
            .len(),
        3
    );
    assert_eq!(
        result(&call(dir, &auth, "get_room", json!({"room":"E1S2"})))["room"]["stock"]["energy"],
        100
    );
    assert_eq!(
        result(&call(
            dir,
            &auth,
            "resource_stock",
            json!({"resource":"energy"})
        ))["inventory"]["total"],
        130
    );
    enable(dir, &json!("another"), "shard1").unwrap();
    assert_ne!(access(dir)["key"], auth["key"]);
    assert_eq!(
        call(dir, &auth, "account_summary", json!({}))["error"]["code"],
        -32001
    );
    clear(dir).unwrap();
    assert!(access(dir).is_null());
    assert!(!dir.join("overview.json").exists());
}

#[test]
fn tools_are_read_only_and_docs_have_ranked_bounded_results() {
    let fixture = Fixture::new();
    let dir = &fixture.0;
    let auth = access(dir);
    assert!(protocol::TOOLS
        .as_array()
        .unwrap()
        .iter()
        .all(|s| s["annotations"]["readOnlyHint"] == true));
    let mut docs: Vec<_> = (0..20)
        .map(|i| json!({"id":format!("Creep.{i}"),"text":"See Game.market"}))
        .collect();
    docs.push(json!({"id":"Game.market","text":"Market API","cpu":"low"}));
    publish(dir, &auth, "docs", &json!({"at":123,"items":docs})).unwrap();
    let hits = result(&call(
        dir,
        &auth,
        "search_api",
        json!({"query":"game.market"}),
    ));
    assert_eq!(hits["matches"].as_array().unwrap().len(), 15);
    assert_eq!(hits["matches"][0]["id"], "Game.market");
    let entry = result(&call(dir, &auth, "get_api", json!({"id":"Game.market"})));
    assert_eq!(entry["entry"]["cpu"], "low");
    for (name, args) in [
        ("write", json!({})),
        ("get_api", json!({"id":"Game.market","other":0})),
        ("search_api", json!({"query":" "})),
    ] {
        assert_eq!(call(dir, &auth, name, args)["result"]["isError"], true)
    }
    assert!(protocol::respond(
        dir,
        json!({"jsonrpc":"2.0","method":"notifications/initialized"}),
        &auth
    )
    .is_none());
    assert_eq!(
        protocol::parse(dir, b"bad", &auth).unwrap()["error"]["code"],
        -32700
    );
    assert_eq!(
        call(dir, &Value::Null, "get_api", json!({"id":"Game.market"}))["error"]["code"],
        -32001
    );
}
