import 'drive.dart';
import 'user.dart';

class TimelineEntry {
  final String status;
  final DateTime at;
  final String? remarks;

  TimelineEntry({
    required this.status,
    required this.at,
    this.remarks,
  });

  factory TimelineEntry.fromJson(Map<String, dynamic> json) {
    return TimelineEntry(
      status: json['status'] as String? ?? '',
      at: DateTime.tryParse(json['at']?.toString() ?? json['changedAt']?.toString() ?? '') ?? DateTime.now(),
      remarks: (json['remarks'] ?? json['note']) as String?,
    );
  }
}

class InterviewSlot {
  final DateTime? startsAt;
  final String? mode; // 'Online' | 'Onsite'
  final String? location;
  final int? durationMinutes;

  InterviewSlot({
    this.startsAt,
    this.mode,
    this.location,
    this.durationMinutes,
  });

  factory InterviewSlot.fromJson(Map<String, dynamic> json) {
    return InterviewSlot(
      startsAt: json['startsAt'] != null ? DateTime.tryParse(json['startsAt'].toString()) : null,
      mode: json['mode'] as String?,
      location: json['location'] as String?,
      durationMinutes: (json['durationMinutes'] as num?)?.toInt(),
    );
  }
}

class Application {
  final String id;
  final Drive? drive;
  final User? student;
  final String status; // 'Applied' | 'Shortlisted' | 'OA' | 'Interview' | 'Offered' | 'Rejected'
  final List<TimelineEntry> timeline;
  final InterviewSlot? interviewSlot;
  final double? offerCtc;
  final String? remarks;
  final DateTime createdAt;

  Application({
    required this.id,
    this.drive,
    this.student,
    required this.status,
    this.timeline = const [],
    this.interviewSlot,
    this.offerCtc,
    this.remarks,
    required this.createdAt,
  });

  factory Application.fromJson(Map<String, dynamic> json) {
    Drive? d;
    if (json['drive'] != null && json['drive'] is Map<String, dynamic>) {
      d = Drive.fromJson(json['drive'] as Map<String, dynamic>);
    }

    User? u;
    if (json['student'] != null && json['student'] is Map<String, dynamic>) {
      u = User.fromJson(json['student'] as Map<String, dynamic>);
    }

    final tList = ((json['timeline'] ?? json['statusHistory']) as List<dynamic>?)
            ?.whereType<Map<String, dynamic>>()
            .map((e) => TimelineEntry.fromJson(e))
            .toList() ??
        [];

    InterviewSlot? slot;
    if (json['interviewSlot'] != null && json['interviewSlot'] is Map<String, dynamic>) {
      slot = InterviewSlot.fromJson(json['interviewSlot'] as Map<String, dynamic>);
    }

    final createdStr = json['createdAt']?.toString() ?? json['appliedAt']?.toString();
    final cAt = createdStr != null ? DateTime.tryParse(createdStr) : null;

    return Application(
      id: (json['_id'] ?? json['id'] ?? '').toString(),
      drive: d,
      student: u,
      status: json['status'] as String? ?? 'Applied',
      timeline: tList,
      interviewSlot: slot,
      offerCtc: (json['offerCtc'] as num?)?.toDouble(),
      remarks: json['remarks'] as String?,
      createdAt: cAt ?? DateTime.now(),
    );
  }
}
