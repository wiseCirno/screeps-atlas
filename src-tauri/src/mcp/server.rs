use super::{access, protocol};
use axum::{
    body::Bytes,
    extract::{DefaultBodyLimit, State},
    http::{header, HeaderMap, StatusCode},
    response::{IntoResponse, Response},
    routing::post,
    Router,
};
use std::{io, path::PathBuf};
use tokio::sync::oneshot;

const HOST: &str = "127.0.0.1:31742";
pub const URL: &str = "http://127.0.0.1:31742/mcp";

async fn handle(State(dir): State<PathBuf>, headers: HeaderMap, body: Bytes) -> Response {
    let value = |k| headers.get(k).and_then(|v| v.to_str().ok()).unwrap_or("");
    // Native clients only. Never allow browser origins or DNS aliases.
    if headers.contains_key(header::ORIGIN) || value(header::HOST) != HOST {
        return StatusCode::FORBIDDEN.into_response();
    }
    let auth = access(&dir);
    let Some(key) = auth["key"].as_str() else {
        return StatusCode::FORBIDDEN.into_response();
    };
    if value(header::AUTHORIZATION).strip_prefix("Bearer ") != Some(key) {
        return StatusCode::UNAUTHORIZED.into_response();
    }
    if value(header::CONTENT_TYPE).split(';').next() != Some("application/json") {
        return StatusCode::UNSUPPORTED_MEDIA_TYPE.into_response();
    }
    if let Some(v) = headers.get("MCP-Protocol-Version") {
        if !matches!(v.to_str(), Ok("2025-03-26" | "2025-06-18" | "2025-11-25")) {
            return StatusCode::BAD_REQUEST.into_response();
        }
    }
    match protocol::parse(&dir, &body, &auth) {
        Some(reply) => (
            [(header::CONTENT_TYPE, "application/json")],
            reply.to_string(),
        )
            .into_response(),
        None => StatusCode::ACCEPTED.into_response(),
    }
}

type Control = (oneshot::Receiver<()>, Box<dyn FnOnce()>);
pub fn run(dir: PathBuf, control: Option<Control>) -> io::Result<()> {
    let rt = tokio::runtime::Builder::new_current_thread()
        .enable_all()
        .build()?;
    rt.block_on(async move {
        let app = Router::new()
            .route("/mcp", post(handle))
            .layer(DefaultBodyLimit::max(protocol::LIMIT))
            .with_state(dir);
        let listener = tokio::net::TcpListener::bind(HOST).await?;
        let server = axum::serve(listener, app);
        if let Some((stop, ready)) = control {
            ready();
            server
                .with_graceful_shutdown(async move {
                    let _ = stop.await;
                })
                .await
        } else {
            server.await
        }
    })
}

#[cfg(windows)]
pub use scm::{dispatch, status};
#[cfg(not(windows))]
pub fn dispatch(_: PathBuf) {}
#[cfg(not(windows))]
pub fn status() -> &'static str {
    "unavailable"
}

#[cfg(windows)]
mod scm {
    use super::*;
    use std::{ffi::OsString, sync::OnceLock, time::Duration};
    use windows_service::{
        define_windows_service,
        service::{
            ServiceAccess, ServiceControl, ServiceControlAccept, ServiceExitCode, ServiceState,
            ServiceStatus, ServiceType,
        },
        service_control_handler::{self, ServiceControlHandlerResult as Handler},
        service_dispatcher,
        service_manager::{ServiceManager, ServiceManagerAccess},
    };
    const NAME: &str = "ScreepsPowerToysMcp";
    static DIR: OnceLock<PathBuf> = OnceLock::new();
    define_windows_service!(service_entry, service_main);
    pub fn dispatch(dir: PathBuf) {
        let _ = DIR.set(dir);
        let _ = service_dispatcher::start(NAME, service_entry);
    }
    pub fn status() -> &'static str {
        let Ok(manager) =
            ServiceManager::local_computer(None::<&str>, ServiceManagerAccess::CONNECT)
        else {
            return "unavailable";
        };
        match manager
            .open_service(NAME, ServiceAccess::QUERY_STATUS)
            .and_then(|s| s.query_status())
        {
            Ok(v) if v.current_state == ServiceState::Running => "running",
            Ok(_) => "stopped",
            Err(windows_service::Error::Winapi(e)) if e.raw_os_error() == Some(1060) => "absent",
            Err(_) => "unavailable",
        }
    }
    fn service_main(_: Vec<OsString>) {
        let (tx, rx) = oneshot::channel();
        let mut stop = Some(tx);
        let Ok(handle) = service_control_handler::register(NAME, move |event| match event {
            ServiceControl::Interrogate => Handler::NoError,
            ServiceControl::Stop | ServiceControl::Shutdown => {
                if let Some(tx) = stop.take() {
                    let _ = tx.send(());
                }
                Handler::NoError
            }
            _ => Handler::NotImplemented,
        }) else {
            return;
        };
        let report = move |state, code| {
            let _ = handle.set_service_status(ServiceStatus {
                service_type: ServiceType::OWN_PROCESS,
                current_state: state,
                controls_accepted: if state == ServiceState::Running {
                    ServiceControlAccept::STOP | ServiceControlAccept::SHUTDOWN
                } else {
                    ServiceControlAccept::empty()
                },
                exit_code: ServiceExitCode::Win32(code),
                checkpoint: 0,
                wait_hint: Duration::default(),
                process_id: None,
            });
        };
        let result = run(
            DIR.get().unwrap().clone(),
            Some((rx, Box::new(move || report(ServiceState::Running, 0)))),
        );
        report(ServiceState::Stopped, if result.is_ok() { 0 } else { 1 });
    }
}
