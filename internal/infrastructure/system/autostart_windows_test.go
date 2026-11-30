//go:build windows

package system

import "testing"

func TestIsStudyFlowCommand(t *testing.T) {
	tests := []struct {
		name    string
		command string
		want    bool
	}{
		{"旧安装路径", `"D:\Old Folder\StudyFlow.exe"`, true},
		{"无引号旧路径", `D:\Old Folder\StudyFlow.exe`, true},
		{"其他程序", `"D:\Other\Other.exe"`, false},
		{"附带参数", `"D:\Other\StudyFlow.exe" --other`, false},
		{"空值", ``, false},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if got := isStudyFlowCommand(tt.command); got != tt.want {
				t.Fatalf("isStudyFlowCommand(%q) = %v, want %v", tt.command, got, tt.want)
			}
		})
	}
}
