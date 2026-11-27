class DriveEligibility {
  final bool isEligible;
  final List<String> reasons;

  DriveEligibility({
    required this.isEligible,
    this.reasons = const [],
  });

  factory DriveEligibility.fromJson(Map<String, dynamic> json) {
    return DriveEligibility(
      isEligible: (json['isEligible'] ?? json['eligible']) as bool? ?? false,
      reasons: (json['reasons'] as List<dynamic>?)?.map((e) => e.toString()).toList() ?? [],
    );
  }
}

class Drive {
  final String id;
  final String companyName;
  final String jobRole;
  final String description;
  final String? location;
  final double minCgpa;
  final List<String> allowedBranches;
  final int maxBacklogs;
  final double package; // LPA
  final DateTime deadline;
  final bool isActive;
  final String? recruiterId;
  final String? recruiterName;
  final String? recruiterEmail;
  final DriveEligibility? eligibility;
  final bool hasApplied;
  final String? applicationId;

  Drive({
    required this.id,
    required this.companyName,
    required this.jobRole,
    required this.description,
    this.location,
    required this.minCgpa,
    required this.allowedBranches,
    required this.maxBacklogs,
    required this.package,
    required this.deadline,
    this.isActive = true,
    this.recruiterId,
    this.recruiterName,
    this.recruiterEmail,
    this.eligibility,
    this.hasApplied = false,
    this.applicationId,
  });

  bool get isExpired => DateTime.now().isAfter(deadline);

  factory Drive.fromJson(Map<String, dynamic> json) {
    String? rId;
    String? rName;
    String? rEmail;

    if (json['recruiter'] != null) {
      if (json['recruiter'] is Map<String, dynamic>) {
        final r = json['recruiter'] as Map<String, dynamic>;
        rId = (r['_id'] ?? r['id'])?.toString();
        rName = r['name']?.toString();
        rEmail = r['email']?.toString();
      } else {
        rId = json['recruiter'].toString();
      }
    }

    return Drive(
      id: (json['_id'] ?? json['id'] ?? '').toString(),
      companyName: json['companyName'] as String? ?? '',
      jobRole: json['jobRole'] as String? ?? '',
      description: json['description'] as String? ?? '',
      location: json['location'] as String?,
      minCgpa: (json['minCgpa'] as num?)?.toDouble() ?? 0.0,
      allowedBranches: (json['allowedBranches'] as List<dynamic>?)?.map((e) => e.toString()).toList() ?? [],
      maxBacklogs: (json['maxBacklogs'] as num?)?.toInt() ?? 0,
      package: (json['package'] as num?)?.toDouble() ?? 0.0,
      deadline: DateTime.tryParse(json['deadline']?.toString() ?? '') ?? DateTime.now(),
      isActive: json['isActive'] as bool? ?? true,
      recruiterId: rId,
      recruiterName: rName,
      recruiterEmail: rEmail,
      eligibility: json['eligibility'] != null && json['eligibility'] is Map<String, dynamic>
          ? DriveEligibility.fromJson(json['eligibility'] as Map<String, dynamic>)
          : null,
      hasApplied: json['hasApplied'] as bool? ?? false,
      applicationId: json['applicationId']?.toString(),
    );
  }
}
