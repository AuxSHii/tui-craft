package main

// Compile-only verification harness: ensures generated ui_generated.go
// always compiles cleanly with zero edits to main.go.
func main() {
	_ = RenderUI(UiState{}, DesignWidth, DesignHeight)
}
