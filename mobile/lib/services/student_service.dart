import '../models/user.dart';
import '../models/drive.dart';
import '../models/application.dart';
import 'api_service.dart';

class StudentService {
  final ApiService _api = ApiService();

  Future<User> getProfile() async {
    final res = await _api.get('/student/profile');
    final data = (res['profile'] ?? res['student'] ?? res['user'] ?? res) as Map<String, dynamic>;
    return User.fromJson(data);
  }

  Future<User> updateResumeUrl(String resumeUrl) async {
    final res = await _api.patch('/student/profile', {'resumeUrl': resumeUrl.trim()});
    final data = (res['profile'] ?? res['student'] ?? res['user'] ?? res) as Map<String, dynamic>;
    return User.fromJson(data);
  }

  Future<List<Drive>> getDrives() async {
    final res = await _api.get('/student/drives');
    final list = res['drives'] as List<dynamic>? ?? [];
    return list.map((e) => Drive.fromJson(e as Map<String, dynamic>)).toList();
  }

  Future<Application> applyToDrive(String driveId) async {
    final res = await _api.post('/student/drives/$driveId/apply', {});
    return Application.fromJson(res['application'] as Map<String, dynamic>);
  }

  Future<List<Application>> getApplications() async {
    final res = await _api.get('/student/applications');
    final list = res['applications'] as List<dynamic>? ?? [];
    return list.map((e) => Application.fromJson(e as Map<String, dynamic>)).toList();
  }
}
