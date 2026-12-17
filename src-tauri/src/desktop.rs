use crate::{session_request, Gateway};
use serde_json::Value;
use std::{
    collections::HashMap,
    sync::atomic::{AtomicU64, Ordering},
    time::Duration,
};
use tauri::{
    menu::{Menu, MenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Manager, WindowEvent,
};
use tauri_plugin_notification::NotificationExt;

const TRAY: &str = "atlas";
#[derive(Default)]
pub struct Desktop(AtomicU64);

fn restore(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.show();
        let _ = window.unminimize();
        let _ = window.set_focus();
    }
}

#[cfg(windows)]
#[test]
#[ignore = "requires an interactive Windows session"]
fn tray_lifecycle() {
    let mut context = tauri::generate_context!();
    context.config_mut().app.windows.clear();
    let app = tauri::Builder::default()
        .any_thread()
        .setup(|app| {
            let handle = app.handle();
            tray(handle, true, "Show", "Quit")?;
            assert!(handle.tray_by_id(TRAY).is_some());
            tray(handle, true, "打开", "退出")?;
            tray(handle, false, "", "")?;
            assert!(handle.tray_by_id(TRAY).is_none());
            handle.exit(0);
            Ok(())
        })
        .build(context)
        .unwrap();
    assert_eq!(app.run_return(|_, _| {}), 0);
}

pub fn close(window: &tauri::Window, event: &WindowEvent) {
    if let WindowEvent::CloseRequested { api, .. } = event {
        if window.label() == "main"
            && window.app_handle().tray_by_id(TRAY).is_some()
            && window.hide().is_ok()
        {
            api.prevent_close();
        }
    }
}

fn tray(app: &AppHandle, enabled: bool, open: &str, quit: &str) -> tauri::Result<()> {
    if !enabled {
        app.remove_tray_by_id(TRAY);
        return Ok(());
    }
    let show = MenuItem::with_id(app, "restore", open, true, None::<&str>)?;
    let exit = MenuItem::with_id(app, "quit", quit, true, None::<&str>)?;
    let menu = Menu::with_items(app, &[&show, &exit])?;
    if let Some(icon) = app.tray_by_id(TRAY) {
        return icon.set_menu(Some(menu));
    }
    let mut builder = TrayIconBuilder::with_id(TRAY)
        .tooltip("Screeps Atlas")
        .menu(&menu)
        .show_menu_on_left_click(false);
    if let Some(icon) = app.default_window_icon() {
        builder = builder.icon(icon.clone())
    }
    builder
        .on_menu_event(|app, event| match event.id.as_ref() {
            "restore" => restore(app),
            "quit" => app.exit(0),
            _ => (),
        })
        .on_tray_icon_event(|icon, event| {
            if matches!(
                event,
                TrayIconEvent::Click {
                    button: MouseButton::Left,
                    button_state: MouseButtonState::Up,
                    ..
                }
            ) {
                restore(icon.app_handle());
            }
        })
        .build(app)?;
    Ok(())
}

// The index contains only the last item in each thread. Keep IDs, never message content.
#[derive(Default)]
struct Inbox {
    started: bool,
    latest: HashMap<String, String>,
}
impl Inbox {
    fn changed(&mut self, data: &Value) -> bool {
        let Some(rows) = data["messages"].as_array() else {
            return false;
        };
        let mut changed = false;
        for row in rows {
            let msg = &row["message"];
            let Some(peer) = msg["respondent"].as_str().or(row["_id"].as_str()) else {
                continue;
            };
            let Some(id) = msg["_id"].as_str() else {
                continue;
            };
            // Screeps message IDs are ordered MongoDB ObjectIds.
            if self
                .latest
                .get(peer)
                .is_some_and(|prev| prev.as_str() >= id)
            {
                continue;
            }
            self.latest.insert(peer.to_owned(), id.to_owned());
            changed |= self.started && msg["type"] == "in" && msg["unread"] == true;
        }
        self.started = true;
        changed
    }
}

#[tauri::command]
pub fn desktop_options(
    app: AppHandle,
    minimize: bool,
    session: Option<u64>,
    open: String,
    quit: String,
    alert: String,
) -> Result<(), String> {
    let seq = app.state::<Desktop>().0.fetch_add(1, Ordering::SeqCst) + 1;
    tray(&app, minimize, &open, &quit).map_err(|_| "trayError".to_string())?;
    if let Some(session) = session {
        tauri::async_runtime::spawn(async move {
            let current = || app.state::<Desktop>().0.load(Ordering::SeqCst) == seq;
            let mut inbox = Inbox::default();
            while current() {
                let api = app.state::<Gateway>();
                let response =
                    session_request(&api, session, "user/messages/index", None, false).await;
                if !current() {
                    break;
                }
                match response {
                    Ok(data) => {
                        if inbox.changed(&data) && current() {
                            let _ = app
                                .notification()
                                .builder()
                                .title("Screeps Atlas")
                                .body(alert.clone())
                                .show();
                        }
                    }
                    Err(e) if e == "denied" => break,
                    Err(_) => (),
                }
                tokio::time::sleep(Duration::from_secs(30)).await;
            }
        });
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;
    #[test]
    fn notify_after_baseline_and_only_once() {
        let mut inbox = Inbox::default();
        let row = |id: &str, peer: &str, ty: &str, unread: bool| json!({"messages":[{"_id":peer,"message":{"_id":id,"type":ty,"unread":unread}}]});
        assert!(!inbox.changed(&json!({})));
        assert!(!inbox.changed(&row("01", "A", "in", true)));
        assert!(!inbox.changed(&row("02", "A", "out", true)));
        assert!(!inbox.changed(&row("03", "A", "in", false)));
        assert!(inbox.changed(&row("04", "A", "in", true)));
        assert!(!inbox.changed(&row("04", "A", "in", true)));
        assert!(!inbox.changed(&row("01", "A", "in", true)));
        assert!(inbox.changed(&row("05", "B", "in", true)));
    }
}
