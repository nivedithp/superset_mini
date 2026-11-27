import '../models/user.dart';
import 'api_service.dart';

class AuthService {
  final ApiService _api = ApiService();

  Future<User> login({
    required String email,
    required String password,
    String? role,
  }) async {
    final body = <String, dynamic>{
      'email': email.trim().toLowerCase(),
      'password': password,
    };
    if (role != null) body['role'] = role;

    final res = await _api.post('/auth/login', body);
    final token = res['token'] as String?;
    await _api.setToken(token);
    return User.fromJson(res['user'] as Map<String, dynamic>);
  }

  Future<User> register({
    required String email,
    required String rollNumber,
    required String password,
  }) async {
    final body = {
      'email': email.trim().toLowerCase(),
      'rollNumber': rollNumber.trim().toUpperCase(),
      'password': password,
    };

    final res = await _api.post('/auth/register', body);
    final token = res['token'] as String?;
    await _api.setToken(token);
    return User.fromJson(res['user'] as Map<String, dynamic>);
  }

  Future<User?> getMe() async {
    try {
      final res = await _api.get('/auth/me');
      return User.fromJson(res['user'] as Map<String, dynamic>);
    } catch (_) {
      return null;
    }
  }

  Future<void> logout() async {
    await _api.setToken(null);
  }
}
