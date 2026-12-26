package com.portal.attendance.exception;

/**
 * Thrown when caller-supplied attendance identifiers, queries, or batch elements
 * violate hygiene or boundary validation rules.
 */
public class InvalidAttendanceInputException extends RuntimeException {

    public InvalidAttendanceInputException(String message) {
        super(message);
    }
}
