package sessions

import (
	"database/sql"
	"errors"
	"time"

	"exam_notify/internal/infrastructure/persistence"
	"exam_notify/internal/shared/studycalendar"
)

// EditFinished 更正已完成记录，沿用原来源。计时记录保留计划归属和原暂停时长。
func EditFinished(db *persistence.Queries, id string, in ManualInput, now time.Time) error {
	return db.WithTx(func(tx *persistence.Queries) error {
		var subjectID, duration int64
		var oldStart, oldEnd, source string
		err := tx.QueryRow(`SELECT subject_id,start_at,end_at,duration_seconds,source
			FROM sessions WHERE id=? AND deleted=0 AND end_at IS NOT NULL`, id).
			Scan(&subjectID, &oldStart, &oldEnd, &duration, &source)
		if errors.Is(err, sql.ErrNoRows) {
			return errors.New("找不到可编辑的学习记录")
		}
		if err != nil {
			return err
		}
		if in.SubjectID == subjectID && in.StartAt == oldStart && in.EndAt == oldEnd {
			return UpdateNote(tx, id, in.Note)
		}

		loc := studycalendar.Location
		modifier, err := dayModifier(tx)
		if err != nil {
			return err
		}
		if modifier == "'localtime'" {
			loc = time.Local
		}
		previous, err := editedInterval(oldStart, oldEnd, loc)
		if err != nil {
			return err
		}
		next, err := editedInterval(in.StartAt, in.EndAt, loc)
		if err != nil {
			return err
		}
		previousDay := previous.start.In(loc).Format(time.DateOnly)
		nextDay := next.start.In(loc).Format(time.DateOnly)
		changedTime := !next.start.Equal(previous.start) || !next.end.Equal(previous.end)
		if source == "timer" {
			if in.SubjectID != subjectID || nextDay != previousDay ||
				next.end.In(loc).Format(time.DateOnly) != previous.end.In(loc).Format(time.DateOnly) {
				return errors.New("计时记录保留原学习项目和日期")
			}
		} else if in.SubjectID != subjectID || nextDay != previousDay {
			if err := validateManualSubject(tx, in.SubjectID, nextDay); err != nil {
				return err
			}
		}

		if changedTime {
			span := int64(next.end.Sub(next.start) / time.Second)
			if source == "timer" {
				pause := max(int64(previous.end.Sub(previous.start)/time.Second)-duration, 0)
				span -= pause
			}
			if span < 600 {
				return errors.New("学习记录不能少于 10 分钟，请调整时间")
			}
			if err := checkRecordOverlap(tx, next.start, next.end, id); err != nil {
				return err
			}
			duration = span
			if !next.start.Equal(previous.start) {
				oldStart = next.start.UTC().Format(time.RFC3339)
			}
			if !next.end.Equal(previous.end) {
				oldEnd = next.end.UTC().Format(time.RFC3339)
			}
		}
		if source != "timer" && (changedTime || in.SubjectID != subjectID) {
			warning, err := manualPlanConflict(tx, in.SubjectID, next.start, next.end, now)
			if err != nil {
				return err
			}
			if warning != nil && warning.Token != in.PlanConflictToken {
				return warning
			}
		}
		_, err = tx.Exec(`UPDATE sessions SET subject_id=?,start_at=?,end_at=?,duration_seconds=?,note=?
			WHERE id=? AND deleted=0 AND end_at IS NOT NULL`, in.SubjectID, oldStart, oldEnd, duration, in.Note, id)
		return err
	})
}

type recordInterval struct {
	start time.Time
	end   time.Time
}

func editedInterval(rawStart, rawEnd string, loc *time.Location) (recordInterval, error) {
	start, startErr := parseOverlapTime(rawStart, loc)
	end, endErr := parseOverlapTime(rawEnd, loc)
	if startErr != nil || endErr != nil {
		return recordInterval{}, errors.New("学习记录时间无效")
	}
	start, end = start.Truncate(time.Second), end.Truncate(time.Second)
	if !end.After(start) {
		return recordInterval{}, errors.New("结束时间必须晚于开始时间")
	}
	return recordInterval{start: start, end: end}, nil
}
