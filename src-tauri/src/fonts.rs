//! Only font family names are exposed to the webview. Keep paths and font files private.
use std::collections::BTreeMap;

type Family = BTreeMap<String, String>;

#[cfg(windows)]
fn enumerate() -> Result<Vec<Family>, String> {
    use windows::Win32::Graphics::DirectWrite::{
        DWriteCreateFactory, IDWriteFactory, IDWriteLocalizedStrings, DWRITE_FACTORY_TYPE_SHARED,
    };

    fn names(strings: IDWriteLocalizedStrings) -> windows::core::Result<Family> {
        let mut out = Family::new();
        // DirectWrite reports UTF-16 lengths excluding the final null.
        unsafe {
            for index in 0..strings.GetCount() {
                let mut locale = vec![0; strings.GetLocaleNameLength(index)? as usize + 1];
                let mut name = vec![0; strings.GetStringLength(index)? as usize + 1];
                strings.GetLocaleName(index, &mut locale)?;
                strings.GetString(index, &mut name)?;
                let locale = String::from_utf16_lossy(&locale[..locale.len() - 1]);
                let name = String::from_utf16_lossy(&name[..name.len() - 1]);
                if !name.trim().is_empty() && !name.starts_with('@') {
                    out.insert(locale.to_ascii_lowercase(), name);
                }
            }
        }
        Ok(out)
    }

    let mut families = Vec::new();
    // All COM interfaces are owned by this worker and dropped before it returns.
    unsafe {
        let factory: IDWriteFactory =
            DWriteCreateFactory(DWRITE_FACTORY_TYPE_SHARED).map_err(|_| "fonts")?;
        let mut collection = None;
        factory
            .GetSystemFontCollection(&mut collection, true)
            .map_err(|_| "fonts")?;
        let collection = collection.ok_or("fonts")?;
        for index in 0..collection.GetFontFamilyCount() {
            let result = collection
                .GetFontFamily(index)
                .and_then(|family| family.GetFamilyNames())
                .and_then(names);
            if let Ok(family) = result {
                if !family.is_empty() {
                    families.push(family);
                }
            }
        }
    }
    Ok(families)
}

#[cfg(not(windows))]
fn enumerate() -> Result<Vec<Family>, String> {
    Ok(Vec::new())
}

#[tauri::command]
pub async fn installed_fonts() -> Result<Vec<Family>, String> {
    tauri::async_runtime::spawn_blocking(enumerate)
        .await
        .map_err(|_| "fonts".to_string())?
}

#[test]
#[cfg(windows)]
fn windows_catalog_has_family_names() {
    let families = enumerate().unwrap();
    let localized = families
        .iter()
        .filter(|f| f.keys().any(|k| k.starts_with("zh")))
        .count();
    println!(
        "DirectWrite returned {} families, {} with Chinese aliases",
        families.len(),
        localized
    );
    assert!(!families.is_empty());
    assert!(families
        .iter()
        .flat_map(|f| f.values())
        .all(|n| !n.is_empty() && !n.contains('\0')));
}
