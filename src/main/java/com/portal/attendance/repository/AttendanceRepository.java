package com.portal.attendance.repository;

import com.portal.attendance.model.AttendanceRecord;
import com.portal.attendance.model.AttendanceStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

/**
 * Spring Data JPA repository using strictly parameterized derived and JPQL queries.
 * String concatenation is never used in query construction.
 */
@Repository
public interface AttendanceRepository extends JpaRepository<AttendanceRecord, Long> {

    List<AttendanceRecord> findByStudentIdOrderBySessionDateDesc(String studentId);

    @Query("""
            SELECT r FROM AttendanceRecord r
            WHERE r.studentId = :studentId
              AND r.courseCode = :courseCode
            ORDER BY r.sessionDate DESC
            """)
    List<AttendanceRecord> findByStudentAndCourse(
            @Param("studentId") String studentId,
            @Param("courseCode") String courseCode
    );

    long countByStudentIdAndStatus(String studentId, AttendanceStatus status);
}
