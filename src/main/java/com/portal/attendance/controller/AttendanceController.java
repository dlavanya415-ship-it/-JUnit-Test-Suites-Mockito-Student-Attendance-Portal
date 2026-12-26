package com.portal.attendance.controller;

import com.portal.attendance.config.AttendanceProperties;
import com.portal.attendance.dto.AttendanceRequest;
import com.portal.attendance.dto.AttendanceResponse;
import com.portal.attendance.dto.BatchIngestResult;
import com.portal.attendance.service.AttendanceService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/attendance")
public class AttendanceController {

    private final AttendanceService attendanceService;
    private final AttendanceProperties properties;

    public AttendanceController(
            AttendanceService attendanceService,
            AttendanceProperties properties
    ) {
        this.attendanceService = attendanceService;
        this.properties = properties;
    }

    @PostMapping
    public ResponseEntity<AttendanceResponse> recordAttendance(@Valid @RequestBody AttendanceRequest request) {
        AttendanceResponse created = attendanceService.recordAttendance(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping("/{id}")
    public ResponseEntity<AttendanceResponse> getById(@PathVariable Long id) {
        return ResponseEntity.ok(attendanceService.findById(id));
    }

    @GetMapping
    public ResponseEntity<List<AttendanceResponse>> findByStudent(
            @RequestParam("studentId") String studentId,
            @RequestParam(value = "courseCode", required = false) String courseCode
    ) {
        if (courseCode != null && !courseCode.isBlank()) {
            return ResponseEntity.ok(attendanceService.searchByStudentAndCourse(studentId, courseCode));
        }
        return ResponseEntity.ok(attendanceService.findByStudentId(studentId));
    }

    @PostMapping("/seed")
    public ResponseEntity<BatchIngestResult> seedConfiguredDataset() {
        var dataset = attendanceService.buildSyntheticDataset(properties.datasetSize());
        return ResponseEntity.status(HttpStatus.CREATED).body(attendanceService.saveBatch(dataset));
    }
}
