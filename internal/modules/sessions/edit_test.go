package sessions

import (
	"testing"
	"time"

	"exam_notify/internal/shared/studycalendar"
)

func TestEditFinishedTimerKeepsPauseAndPlan(t *testing.T) {
	db := sessionTestDB(t)
	now := time.Date(2026, 11, 5, 15, 0, 0, 0, studycalendar.Location)
	_, err := db.Exec(`INSERT INTO sessions(id,subject_id,plan_id,start_at,end_at,duration_seconds,break_used_seconds,source)
		VALUES(1,1,1,'2026-11-05T11:00:12+08:00','2026-11-05T11:25:12+08:00',1200,180,'timer'),
		      (2,1,NULL,'2026-11-05T11:40:00+08:00','2026-11-05T12:00:00+08:00',1200,0,'manual')`)
	if err != nil {
		t.Fatal(err)
	}
	input := ManualInput{SubjectID: 1, StartAt: "2026-11-05T11:00:12+08:00", EndAt: "2026-11-05T11:30:12+08:00", Note: "更正结束时间"}
	if err := EditFinished(db, "1", input, now); err != nil {
		t.Fatal(err)
	}
	conflict := input
	conflict.EndAt = "2026-11-05T11:50:12+08:00"
	if err := EditFinished(db, "1", conflict, now); err == nil {
		t.Fatal("与其他记录重叠的更正应被拒绝")
	}
	conflict = input
	conflict.SubjectID = 2
	if err := EditFinished(db, "1", conflict, now); err == nil {
		t.Fatal("计时记录不能变更原项目")
	}
	var duration, breakUsed, planID int64
	var source, start, end, note string
	if err := db.QueryRow(`SELECT duration_seconds,break_used_seconds,plan_id,source,start_at,end_at,note
		FROM sessions WHERE id=1`).Scan(&duration, &breakUsed, &planID, &source, &start, &end, &note); err != nil {
		t.Fatal(err)
	}
	if duration != 1500 || breakUsed != 180 || planID != 1 || source != "timer" ||
		start != input.StartAt || end != "2026-11-05T03:30:12Z" || note != input.Note {
		t.Fatalf("更正后的时间或原计时信息不正确: %d, %d, %d, %s, %s, %s, %s", duration, breakUsed, planID, source, start, end, note)
	}
}

func TestEditFinishedManualCanMoveToAnotherProjectAndDay(t *testing.T) {
	db := sessionTestDB(t)
	now := time.Date(2026, 11, 5, 15, 0, 0, 0, studycalendar.Location)
	_, err := db.Exec(`INSERT INTO subjects(id,name,color,created_at) VALUES(2,'英语','#007AFF','2026-11-04');
		INSERT INTO sessions(id,subject_id,start_at,end_at,duration_seconds,source)
		VALUES(1,1,'2026-11-05T11:00:00+08:00','2026-11-05T11:25:00+08:00',1500,'manual')`)
	if err != nil {
		t.Fatal(err)
	}
	input := ManualInput{SubjectID: 2, StartAt: "2026-11-04T11:00:00+08:00", EndAt: "2026-11-04T11:20:00+08:00"}
	if err := EditFinished(db, "1", input, now); err != nil {
		t.Fatal(err)
	}
	var subject, duration int64
	var source, start string
	if err := db.QueryRow(`SELECT subject_id,duration_seconds,source,start_at FROM sessions WHERE id=1`).
		Scan(&subject, &duration, &source, &start); err != nil {
		t.Fatal(err)
	}
	if subject != 2 || duration != 1200 || source != "manual" || start != "2026-11-04T03:00:00Z" {
		t.Fatalf("手动记录更正结果不正确: %d, %d, %s, %s", subject, duration, source, start)
	}
}
