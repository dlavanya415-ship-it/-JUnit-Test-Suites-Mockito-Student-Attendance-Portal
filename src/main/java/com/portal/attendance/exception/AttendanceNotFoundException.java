package com.portal.attendance.exception;

/**
 * Thrown when an attendance record lookup returns no match.
 * Intentionally carries no raw user payload in the public HTTP response.
 */
public class AttendanceNotFoundException extends RuntimeException {

    public AttendanceNotFoundException(String message) {
        super(message);
    }
}
