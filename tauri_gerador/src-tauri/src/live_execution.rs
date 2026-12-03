use serde_json::{json, Value};
use tauri::{AppHandle, Manager, PhysicalPosition, PhysicalSize, WebviewUrl, WebviewWindowBuilder};

#[tauri::command]
pub fn execution_monitors(app: AppHandle) -> Result<Value, String> {
    let window=app.get_webview_window("main").ok_or("Janela principal indisponível.")?;
    let primary=window.primary_monitor().map_err(|e|e.to_string())?;
    let monitors=window.available_monitors().map_err(|e|e.to_string())?;
    let mut ordered=monitors.iter().collect::<Vec<_>>();
    ordered.sort_by_key(|m|(m.position().x,m.position().y));
    Ok(Value::Array(monitors.iter().enumerate().map(|(index,m)|json!({
        "id":format!("{}:{}:{}:{}",m.position().x,m.position().y,m.size().width,m.size().height),
        "name":format!("Tela {} · {} × {}",index+1,m.size().width,m.size().height),
        "left":m.position().x,"top":m.position().y,"width":m.size().width,"height":m.size().height,
        "logical_width":(m.size().width as f64/m.scale_factor()).round() as u32,
        "logical_height":(m.size().height as f64/m.scale_factor()).round() as u32,
        "layout_rank":ordered.iter().position(|p|p.position()==m.position()).unwrap_or(0),
        "display_count":monitors.len(),
        "primary":primary.as_ref().map(|p|p.position()==m.position()).unwrap_or(false)
    })).collect()))
}

#[tauri::command]
pub fn open_execution_display(app: AppHandle, monitor_id: String) -> Result<(), String> {
    let main=app.get_webview_window("main").ok_or("Janela principal indisponível.")?;
    let monitors=main.available_monitors().map_err(|e|e.to_string())?;
    let monitor=monitors.iter().find(|m|format!("{}:{}:{}:{}",m.position().x,m.position().y,m.size().width,m.size().height)==monitor_id)
        .ok_or("Esta tela foi desconectada. Atualize a lista de telas.")?;
    let window=if let Some(w)=app.get_webview_window("execution-display"){w}else{
        WebviewWindowBuilder::new(&app,"execution-display",WebviewUrl::App("execution-live.html".into()))
            .title("itsflow · Ao vivo").visible(false).focused(false).inner_size(1000.,700.)
            .build().map_err(|e|e.to_string())?
    };
    window.set_fullscreen(false).map_err(|e|e.to_string())?;
    window.set_position(PhysicalPosition::new(monitor.position().x,monitor.position().y)).map_err(|e|e.to_string())?;
    window.set_size(PhysicalSize::new(monitor.size().width,monitor.size().height)).map_err(|e|e.to_string())?;
    window.set_fullscreen(true).map_err(|e|e.to_string())?;
    #[cfg(windows)] {
        use windows::Win32::{Foundation::HWND, UI::WindowsAndMessaging::{SetWindowDisplayAffinity,WDA_EXCLUDEFROMCAPTURE}};
        if let Ok(hwnd)=window.hwnd(){unsafe{let _=SetWindowDisplayAffinity(HWND(hwnd.0 as _),WDA_EXCLUDEFROMCAPTURE);}}
    }
    window.show().map_err(|e|e.to_string())?;
    Ok(())
}
