//! Windows clipboard and Explorer thumbnail providers. No external preview executable is required.
use crate::pasteboard::Clip;
use clipboard_win::{
    Clipboard, Getter,
    formats::{self, Format},
};
use std::{io::Cursor, path::Path};

pub(crate) fn read_clip(which: &str) -> Result<Clip, String> {
    // Windows has no named drag pasteboard. WebView2 delivers drag data through DataTransfer.
    if which == "drag" {
        return Ok(Clip::default());
    }
    if which != "general" {
        return Err(format!("unknown pasteboard: {which}"));
    }
    let _clipboard = Clipboard::new_attempts(10).map_err(|e| e.to_string())?;
    let mut clip = Clip::default();
    if formats::FileList.is_format_avail() {
        formats::FileList
            .read_clipboard(&mut clip.paths)
            .map_err(|e| e.to_string())?;
    }
    if formats::Unicode.is_format_avail() {
        let mut text = String::new();
        formats::Unicode
            .read_clipboard(&mut text)
            .map_err(|e| e.to_string())?;
        clip.url = Some(text.trim())
            .filter(|t| t.starts_with("https://") || t.starts_with("http://"))
            .map(str::to_owned);
        clip.text = Some(text);
    }
    clip.image = formats::Bitmap.is_format_avail();
    Ok(clip)
}

pub(crate) fn image_png(which: &str) -> Result<Option<Vec<u8>>, String> {
    if which != "general" {
        return Err("images must come from the general clipboard".into());
    }
    let bytes: Vec<u8> = {
        let _clipboard = Clipboard::new_attempts(10).map_err(|e| e.to_string())?;
        if !formats::Bitmap.is_format_avail() {
            return Ok(None);
        }
        let mut bytes = Vec::new();
        formats::Bitmap
            .read_clipboard(&mut bytes)
            .map_err(|e| e.to_string())?;
        bytes
    };
    let image = image::load_from_memory_with_format(&bytes, image::ImageFormat::Bmp)
        .map_err(|e| e.to_string())?;
    let mut png = Cursor::new(Vec::new());
    image
        .write_to(&mut png, image::ImageFormat::Png)
        .map_err(|e| e.to_string())?;
    Ok(Some(png.into_inner()))
}

pub(crate) fn thumbnail(src: &Path, size: u32, dest: &Path) -> Result<(), String> {
    use std::os::windows::ffi::OsStrExt;
    use windows::{
        Win32::{
            Foundation::SIZE,
            Graphics::Gdi::*,
            System::Com::{COINIT_APARTMENTTHREADED, CoInitializeEx, CoUninitialize},
            UI::Shell::{
                IShellItemImageFactory, SHCreateItemFromParsingName, SIIGBF_THUMBNAILONLY,
            },
        },
        core::PCWSTR,
    };
    let path: Vec<u16> = src.as_os_str().encode_wide().chain(Some(0)).collect();
    // This runs on the import worker, with its own COM apartment. Shell handlers and GDI handles
    // are released before the apartment is uninitialized, including on a failed conversion.
    unsafe {
        CoInitializeEx(None, COINIT_APARTMENTTHREADED)
            .ok()
            .map_err(|e| e.to_string())?;
        let result = (|| -> windows::core::Result<()> {
            let factory: IShellItemImageFactory =
                SHCreateItemFromParsingName(PCWSTR(path.as_ptr()), None)?;
            let bitmap = factory.GetImage(
                SIZE {
                    cx: size as i32,
                    cy: size as i32,
                },
                SIIGBF_THUMBNAILONLY,
            )?;
            let result = save_bitmap(bitmap, dest);
            let _ = DeleteObject(bitmap.into());
            result
        })();
        CoUninitialize();
        result.map_err(|e| e.to_string())
    }
}

unsafe fn save_bitmap(
    bitmap: windows::Win32::Graphics::Gdi::HBITMAP,
    dest: &Path,
) -> windows::core::Result<()> {
    use windows::Win32::Graphics::Gdi::*;
    let fail = || windows::core::Error::from_thread();
    let mut info = BITMAP::default();
    if unsafe {
        GetObjectW(
            bitmap.into(),
            size_of::<BITMAP>() as i32,
            Some((&mut info as *mut BITMAP).cast()),
        )
    } == 0
    {
        return Err(fail());
    }
    let (w, h) = (info.bmWidth as u32, info.bmHeight.unsigned_abs());
    if w == 0 || h == 0 || w > 8192 || h > 8192 {
        return Err(windows::core::Error::from_hresult(windows::core::HRESULT(
            0x80070057u32 as i32,
        )));
    }
    let mut dib = BITMAPINFO::default();
    dib.bmiHeader = BITMAPINFOHEADER {
        biSize: size_of::<BITMAPINFOHEADER>() as u32,
        biWidth: w as i32,
        biHeight: -(h as i32),
        biPlanes: 1,
        biBitCount: 32,
        biCompression: BI_RGB.0,
        ..Default::default()
    };
    let dc = unsafe { CreateCompatibleDC(None) };
    if dc.is_invalid() {
        return Err(fail());
    }
    let mut pixels = vec![0u8; (w * h * 4) as usize];
    let lines = unsafe {
        GetDIBits(
            dc,
            bitmap,
            0,
            h,
            Some(pixels.as_mut_ptr().cast()),
            &mut dib,
            DIB_RGB_COLORS,
        )
    };
    let _ = unsafe { DeleteDC(dc) };
    if lines != h as i32 {
        return Err(fail());
    }
    for px in pixels.chunks_exact_mut(4) {
        px.swap(0, 2);
        px[3] = 255;
    }
    if let Some(parent) = dest.parent() {
        std::fs::create_dir_all(parent).map_err(|_| fail())?;
    }
    image::save_buffer_with_format(
        dest,
        &pixels,
        w,
        h,
        image::ColorType::Rgba8,
        image::ImageFormat::Png,
    )
    .map_err(|_| fail())
}
