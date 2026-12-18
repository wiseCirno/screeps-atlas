use super::Reply;
use serde_json::{json, Value};

pub fn page(out: &mut Value, args: &Value, rows: Vec<Value>) {
    let offset = args["offset"].as_u64().unwrap_or(0) as usize;
    let limit = args["limit"].as_u64().unwrap_or(20).min(100) as usize;
    out["total"] = json!(rows.len());
    out["offset"] = json!(offset);
    out["rows"] = Value::Array(rows.into_iter().skip(offset).take(limit).collect());
}
pub fn query(name: &str, data: &Value, args: &Value) -> Reply {
    let field = match name {
        "room_rankings" => "players",
        "player_rooms" => "rooms",
        "player_battles" => "battles",
        "pvp_rankings" if args["by"] == "room" => "battles",
        "pvp_rankings" => "players",
        _ => return Err("Unknown ranking".into()),
    };
    let mut out = json!({"snapshotUnixMs":data["at"],"tick":data["tick"],"shard":data["shard"]});
    let matches = |p: &Value| {
        args["player"].as_str().is_none_or(|name| {
            p.as_str()
                .is_some_and(|s| s.eq_ignore_ascii_case(name.trim()))
        })
    };
    let mut rows = Vec::new();
    for row in data[field].as_array().ok_or("Sync rankings first")? {
        if field == "players" {
            if !matches(&row["name"]) {
                continue;
            }
            if name == "pvp_rankings" {
                if row["damage"].as_u64().unwrap_or(0) == 0 {
                    continue;
                }
                let mut r = super::project(
                    row,
                    &["name", "damage", "share", "topRoom", "self", "combatRooms"],
                );
                r["rank"] = row["pvpRank"].clone();
                rows.push(r);
            } else if row["rank"].is_number() {
                rows.push(row.clone())
            }
        } else if field == "rooms" {
            if matches(&row["player"]) {
                rows.push(row.clone())
            }
        } else {
            if (name == "player_battles") != row["player"].is_string() || !matches(&row["player"]) {
                continue;
            }
            let mut r = row.clone();
            if let (Some(tick), Some(room), Some(shard)) = (
                r["last"].as_u64(),
                r["room"].as_str(),
                data["shard"].as_str(),
            ) {
                r["replay"] = json!(format!(
                    "https://screeps.com/a/#!/history/{shard}/{room}?t={tick}"
                ));
            }
            rows.push(r)
        }
    }
    if field == "players" {
        rows.sort_by_key(|r| r["rank"].as_u64().unwrap_or(u64::MAX))
    }
    page(&mut out, args, rows);
    Ok(out)
}
