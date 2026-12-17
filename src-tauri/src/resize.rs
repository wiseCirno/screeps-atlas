use std::sync::Mutex;
use tauri::{Manager, State, Window};

#[derive(Default)]
pub struct Gesture(Mutex<Option<Bounds>>);

struct Bounds {
    rect: [i32; 4],
    minimum: [i32; 2],
    scale: f64,
}

impl Bounds {
    fn resized(&self, edge: &str, delta: [f64; 2]) -> [i32; 4] {
        let [mut x, mut y, width, height] = self.rect;
        let [dx, dy] = delta.map(|v| (v * self.scale).round().clamp(-32768., 32768.) as i32);
        let w = match edge {
            "w" | "sw" | "nw" => width - dx,
            "e" | "se" | "ne" => width + dx,
            _ => width,
        }
        .max(self.minimum[0]);
        let h = match edge {
            "n" | "nw" | "ne" => height - dy,
            "s" | "sw" | "se" => height + dy,
            _ => height,
        }
        .max(self.minimum[1]);
        if edge.contains('w') {
            x += width - w
        }
        if edge.contains('n') {
            y += height - h
        }
        [x, y, w, h]
    }
}

// Touch input has no held left mouse button. Anchor the opposite edge to
// the original physical bounds instead of accumulating rounded CSS deltas.
#[tauri::command]
pub fn touch_resize(
    window: Window,
    gesture: State<'_, Gesture>,
    edge: String,
    first: bool,
    delta: [f64; 2],
) -> Result<(), String> {
    if !matches!(
        edge.as_str(),
        "n" | "ne" | "e" | "se" | "s" | "sw" | "w" | "nw"
    ) || window.is_maximized().unwrap_or(true)
        || window.is_fullscreen().unwrap_or(true)
    {
        return Err("invalid".into());
    }
    let mut start = gesture.0.lock().map_err(|_| "unavailable")?;
    if first {
        let pos = window.outer_position().map_err(|_| "unavailable")?;
        let size = window.outer_size().map_err(|_| "unavailable")?;
        let inner = window.inner_size().map_err(|_| "unavailable")?;
        let scale = window.scale_factor().map_err(|_| "unavailable")?;
        let config = window
            .config()
            .app
            .windows
            .iter()
            .find(|c| c.label == window.label())
            .ok_or("invalid")?;
        *start = Some(Bounds {
            rect: [pos.x, pos.y, size.width as i32, size.height as i32],
            minimum: [
                (config.min_width.unwrap_or(1.) * scale).ceil() as i32
                    + size.width.saturating_sub(inner.width) as i32,
                (config.min_height.unwrap_or(1.) * scale).ceil() as i32
                    + size.height.saturating_sub(inner.height) as i32,
            ],
            scale,
        });
    }
    let [x, y, w, h] = start.as_ref().ok_or("invalid")?.resized(&edge, delta);
    drop(start);
    #[cfg(windows)]
    {
        use windows_sys::Win32::UI::WindowsAndMessaging::{
            SetWindowPos, SWP_NOACTIVATE, SWP_NOZORDER,
        };
        let hwnd = window.hwnd().map_err(|_| "unavailable")?;
        // SAFETY: this synchronous command targets the invoking window only.
        // Commit position and size together to avoid a jump on north/west drags.
        if unsafe {
            SetWindowPos(
                hwnd.0,
                std::ptr::null_mut(),
                x,
                y,
                w,
                h,
                SWP_NOACTIVATE | SWP_NOZORDER,
            )
        } == 0
        {
            return Err("unavailable".into());
        }
    }
    #[cfg(not(windows))]
    {
        window
            .set_size(tauri::PhysicalSize::new(w as u32, h as u32))
            .map_err(|_| "unavailable")?;
        window
            .set_position(tauri::PhysicalPosition::new(x, y))
            .map_err(|_| "unavailable")?;
    }
    Ok(())
}

#[test]
fn opposite_edge_stays_fixed_at_high_dpi() {
    let b = Bounds {
        rect: [-1520, 100, 1500, 1050],
        minimum: [1410, 987],
        scale: 1.5,
    };
    assert_eq!(b.resized("nw", [500., 500.]), [-1430, 163, 1410, 987]);
    assert_eq!(b.resized("se", [10., 40.]), [-1520, 100, 1515, 1110]);
    assert_eq!(b.resized("w", [-100., 99.]), [-1670, 100, 1650, 1050]);
}
