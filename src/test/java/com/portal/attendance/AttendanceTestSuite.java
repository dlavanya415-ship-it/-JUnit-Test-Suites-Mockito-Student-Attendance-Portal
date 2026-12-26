package com.portal.attendance;

import org.junit.platform.suite.api.SelectClasses;
import org.junit.platform.suite.api.Suite;
import org.junit.platform.suite.api.SuiteDisplayName;

/**
 * Unified JUnit 5 @Suite runner grouping Mockito unit tests and edge-case verification suites.
 * Executed directly by Maven Surefire and GitHub Actions CI.
 */
@Suite
@SuiteDisplayName("Student Attendance Portal — Level 24 QA Test Suite")
@SelectClasses({
        AttendanceServiceMockitoTest.class,
        AttendanceEdgeCaseTest.class
})
public class AttendanceTestSuite {
}
