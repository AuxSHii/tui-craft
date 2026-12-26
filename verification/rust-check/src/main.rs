mod ui_generated;

use ui_generated::{render_ui, UiState};

fn main() {
    // Compile-only verification harness: ensures generated ui_generated.rs
    // always compiles cleanly against ratatui with zero edits to main.rs.
    let _ = (render_ui as fn(&mut ratatui::Frame, &UiState), UiState::default());
}
