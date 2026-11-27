class StudentProfile {
  final String? rollNumber;
  final String? department;
  final double? cgpa;
  final int activeBacklogs;
  final String? resumeUrl;

  StudentProfile({
    this.rollNumber,
    this.department,
    this.cgpa,
    this.activeBacklogs = 0,
    this.resumeUrl,
  });

  factory StudentProfile.fromJson(Map<String, dynamic> json) {
    return StudentProfile(
      rollNumber: json['rollNumber'] as String?,
      department: json['department'] as String?,
      cgpa: json['cgpa'] != null ? (json['cgpa'] as num).toDouble() : null,
      activeBacklogs: json['activeBacklogs'] != null ? (json['activeBacklogs'] as num).toInt() : 0,
      resumeUrl: json['resumeUrl'] as String?,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'rollNumber': rollNumber,
      'department': department,
      'cgpa': cgpa,
      'activeBacklogs': activeBacklogs,
      'resumeUrl': resumeUrl,
    };
  }
}

class User {
  final String id;
  final String name;
  final String email;
  final String role; // 'admin' | 'student' | 'recruiter'
  final bool isRegistered;
  final bool isActive;
  final String? company;
  final StudentProfile? profile;
  final DateTime? lastLoginAt;

  User({
    required this.id,
    required this.name,
    required this.email,
    required this.role,
    this.isRegistered = false,
    this.isActive = true,
    this.company,
    this.profile,
    this.lastLoginAt,
  });

  bool get isAdmin => role == 'admin';
  bool get isStudent => role == 'student';
  bool get isRecruiter => role == 'recruiter';

  factory User.fromJson(Map<String, dynamic> json) {
    return User(
      id: (json['_id'] ?? json['id'] ?? '').toString(),
      name: json['name'] as String? ?? '',
      email: json['email'] as String? ?? '',
      role: json['role'] as String? ?? 'student',
      isRegistered: json['isRegistered'] as bool? ?? false,
      isActive: json['isActive'] as bool? ?? true,
      company: json['company'] as String?,
      profile: json['profile'] != null && json['profile'] is Map<String, dynamic>
          ? StudentProfile.fromJson(json['profile'] as Map<String, dynamic>)
          : null,
      lastLoginAt: json['lastLoginAt'] != null
          ? DateTime.tryParse(json['lastLoginAt'].toString())
          : null,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      '_id': id,
      'name': name,
      'email': email,
      'role': role,
      'isRegistered': isRegistered,
      'isActive': isActive,
      'company': company,
      'profile': profile?.toJson(),
      'lastLoginAt': lastLoginAt?.toIso8601String(),
    };
  }
}
