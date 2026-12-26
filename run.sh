#!/usr/bin/env bash
set -euo pipefail

# One-command test and package script for Student Attendance Portal (Level 24 QA Suite)
# Usage: ./run.sh

if ! command -v java >/dev/null 2>&1; then
  echo "Error: Java 21 is required but 'java' was not found on PATH." >&2
  exit 1
fi

if ! command -v mvn >/dev/null 2>&1; then
  echo "Error: Apache Maven is required but 'mvn' was not found on PATH." >&2
  exit 1
fi

echo "==> Running Java / Maven version check"
java -version
mvn -version

echo "==> Executing JUnit 5 @Suite (AttendanceTestSuite) and packaging JAR"
mvn -B clean package -Dtest=AttendanceTestSuite

echo ""
echo "==> Build & Test Complete"
echo "    Surefire reports: target/surefire-reports/"
echo "    Packaged JAR:     target/student-attendance-portal-1.0.0.jar"
