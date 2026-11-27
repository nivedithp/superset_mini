import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:intl/intl.dart';
import '../../models/drive.dart';
import '../../models/user.dart';
import '../../providers/auth_provider.dart';
import '../../services/admin_service.dart';
import '../../widgets/empty_state.dart';
import 'admin_create_drive_screen.dart';

class AdminHomeScreen extends StatefulWidget {
  const AdminHomeScreen({super.key});

  @override
  State<AdminHomeScreen> createState() => _AdminHomeScreenState();
}

class _AdminHomeScreenState extends State<AdminHomeScreen> {
  final AdminService _adminService = AdminService();
  int _tabIndex = 0;

  AdminAnalytics? _analytics;
  List<Drive> _drives = [];
  List<User> _students = [];
  List<User> _recruiters = [];
  List<AuditLogItem> _logs = [];

  bool _loading = true;
  String? _error;
  String _studentQuery = '';
  String _selectedDept = 'ALL';

  @override
  void initState() {
    super.initState();
    _loadAll();
  }

  Future<void> _loadAll() async {
    setState(() {
      _loading = true;
      _error = null;
    });

    try {
      final results = await Future.wait([
        _adminService.getAnalytics(),
        _adminService.getDrives(),
        _adminService.getStudents(),
        _adminService.getRecruiters(),
        _adminService.getAuditLogs(),
      ]);

      if (mounted) {
        setState(() {
          _analytics = results[0] as AdminAnalytics;
          _drives = results[1] as List<Drive>;
          _students = results[2] as List<User>;
          _recruiters = results[3] as List<User>;
          _logs = results[4] as List<AuditLogItem>;
          _loading = false;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _error = e.toString();
          _loading = false;
        });
      }
    }
  }

  Future<void> _openCreateDrive() async {
    final created = await Navigator.push<bool>(
      context,
      MaterialPageRoute(
        builder: (_) => AdminCreateDriveScreen(recruiters: _recruiters),
      ),
    );
    if (created == true) _loadAll();
  }

  void _showAddStudentDialog() {
    final nameCtrl = TextEditingController();
    final emailCtrl = TextEditingController();
    final rollCtrl = TextEditingController();
    final cgpaCtrl = TextEditingController(text: '8.0');
    final backlogsCtrl = TextEditingController(text: '0');
    String dept = 'CSE';

    showDialog(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDialogState) => AlertDialog(
          title: const Text('Add Student (Pre-load)', style: TextStyle(fontWeight: FontWeight.bold)),
          content: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                const Text(
                  'Students are added as unclaimed records. They can then claim their account using their email and roll number.',
                  style: TextStyle(fontSize: 12, color: Colors.grey),
                ),
                const SizedBox(height: 12),
                TextField(controller: nameCtrl, decoration: const InputDecoration(labelText: 'Full Name *')),
                const SizedBox(height: 10),
                TextField(controller: emailCtrl, decoration: const InputDecoration(labelText: 'College Email *')),
                const SizedBox(height: 10),
                TextField(controller: rollCtrl, decoration: const InputDecoration(labelText: 'Roll Number (e.g. 21CS045) *')),
                const SizedBox(height: 10),
                DropdownButtonFormField<String>(
                  initialValue: dept,
                  decoration: const InputDecoration(labelText: 'Department'),
                  items: ['CSE', 'IT', 'ECE', 'EEE', 'MECH', 'CIVIL']
                      .map((d) => DropdownMenuItem(value: d, child: Text(d)))
                      .toList(),
                  onChanged: (v) {
                    if (v != null) setDialogState(() => dept = v);
                  },
                ),
                const SizedBox(height: 10),
                Row(
                  children: [
                    Expanded(
                      child: TextField(
                        controller: cgpaCtrl,
                        keyboardType: const TextInputType.numberWithOptions(decimal: true),
                        decoration: const InputDecoration(labelText: 'CGPA'),
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: TextField(
                        controller: backlogsCtrl,
                        keyboardType: TextInputType.number,
                        decoration: const InputDecoration(labelText: 'Backlogs'),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
            ElevatedButton(
              style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFF1E293B), foregroundColor: Colors.white),
              onPressed: () async {
                if (nameCtrl.text.isEmpty || emailCtrl.text.isEmpty || rollCtrl.text.isEmpty) {
                  return;
                }
                Navigator.pop(ctx);
                try {
                  await _adminService.createStudent(
                    name: nameCtrl.text.trim(),
                    email: emailCtrl.text.trim(),
                    rollNumber: rollCtrl.text.trim(),
                    department: dept,
                    cgpa: double.tryParse(cgpaCtrl.text.trim()) ?? 0.0,
                    activeBacklogs: int.tryParse(backlogsCtrl.text.trim()) ?? 0,
                  );
                  if (mounted) {
                    ScaffoldMessenger.of(context).showSnackBar(
                      const SnackBar(content: Text('Student added! They can now claim their account.'), backgroundColor: Colors.green),
                    );
                    _loadAll();
                  }
                } catch (e) {
                  if (mounted) {
                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(content: Text(e.toString()), backgroundColor: Colors.red),
                    );
                  }
                }
              },
              child: const Text('Add Student'),
            ),
          ],
        ),
      ),
    );
  }

  void _showAddRecruiterDialog() {
    final nameCtrl = TextEditingController();
    final emailCtrl = TextEditingController();
    final companyCtrl = TextEditingController();
    final passCtrl = TextEditingController(text: 'Password123');

    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Add Recruiter Account', style: TextStyle(fontWeight: FontWeight.bold)),
        content: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              TextField(controller: nameCtrl, decoration: const InputDecoration(labelText: 'Contact Name')),
              const SizedBox(height: 10),
              TextField(controller: emailCtrl, decoration: const InputDecoration(labelText: 'Email Address')),
              const SizedBox(height: 10),
              TextField(controller: companyCtrl, decoration: const InputDecoration(labelText: 'Company')),
              const SizedBox(height: 10),
              TextField(controller: passCtrl, decoration: const InputDecoration(labelText: 'Password (min 8 chars)')),
            ],
          ),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFF1E293B), foregroundColor: Colors.white),
            onPressed: () async {
              if (nameCtrl.text.isEmpty || emailCtrl.text.isEmpty || companyCtrl.text.isEmpty || passCtrl.text.isEmpty) {
                return;
              }
              Navigator.pop(ctx);
              try {
                await _adminService.createRecruiter(
                  name: nameCtrl.text.trim(),
                  email: emailCtrl.text.trim(),
                  company: companyCtrl.text.trim(),
                  password: passCtrl.text.trim(),
                );
                if (mounted) {
                  ScaffoldMessenger.of(context).showSnackBar(
                    const SnackBar(content: Text('Recruiter added successfully!'), backgroundColor: Colors.green),
                  );
                  _loadAll();
                }
              } catch (e) {
                if (mounted) {
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(content: Text(e.toString()), backgroundColor: Colors.red),
                  );
                }
              }
            },
            child: const Text('Create Recruiter'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final auth = Provider.of<AuthProvider>(context);

    return Scaffold(
      backgroundColor: const Color(0xFFF8FAFC),
      appBar: AppBar(
        title: const Text('TPO Admin Dashboard', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 18)),
        backgroundColor: const Color(0xFF1E293B), // Slate 800
        foregroundColor: Colors.white,
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh),
            tooltip: 'Refresh Data',
            onPressed: _loadAll,
          ),
          IconButton(
            icon: const Icon(Icons.logout),
            tooltip: 'Sign Out',
            onPressed: () async {
              final confirm = await showDialog<bool>(
                context: context,
                builder: (ctx) => AlertDialog(
                  title: const Text('Sign Out'),
                  content: const Text('Are you sure you want to sign out?'),
                  actions: [
                    TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
                    ElevatedButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Sign Out')),
                  ],
                ),
              );
              if (confirm == true) await auth.logout();
            },
          ),
        ],
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? Center(child: Text(_error!, style: const TextStyle(color: Colors.red)))
              : IndexedStack(
                  index: _tabIndex,
                  children: [
                    _buildOverviewTab(),
                    _buildDrivesTab(),
                    _buildStudentsTab(),
                    _buildRecruitersTab(),
                  ],
                ),
      floatingActionButton: _tabIndex == 1
          ? FloatingActionButton.extended(
              onPressed: _openCreateDrive,
              backgroundColor: const Color(0xFF1E293B),
              foregroundColor: Colors.white,
              icon: const Icon(Icons.add),
              label: const Text('New Drive'),
            )
          : _tabIndex == 2
              ? FloatingActionButton.extended(
                  onPressed: _showAddStudentDialog,
                  backgroundColor: const Color(0xFF1E293B),
                  foregroundColor: Colors.white,
                  icon: const Icon(Icons.person_add),
                  label: const Text('Add Student'),
                )
              : _tabIndex == 3
                  ? FloatingActionButton.extended(
                      onPressed: _showAddRecruiterDialog,
                      backgroundColor: const Color(0xFF1E293B),
                      foregroundColor: Colors.white,
                      icon: const Icon(Icons.person_add),
                      label: const Text('Add Recruiter'),
                    )
                  : null,
      bottomNavigationBar: NavigationBar(
        selectedIndex: _tabIndex,
        onDestinationSelected: (idx) => setState(() => _tabIndex = idx),
        destinations: const [
          NavigationDestination(
            icon: Icon(Icons.dashboard_outlined),
            selectedIcon: Icon(Icons.dashboard),
            label: 'Overview',
          ),
          NavigationDestination(
            icon: Icon(Icons.business_center_outlined),
            selectedIcon: Icon(Icons.business_center),
            label: 'Drives',
          ),
          NavigationDestination(
            icon: Icon(Icons.school_outlined),
            selectedIcon: Icon(Icons.school),
            label: 'Students',
          ),
          NavigationDestination(
            icon: Icon(Icons.badge_outlined),
            selectedIcon: Icon(Icons.badge),
            label: 'Recruiters',
          ),
        ],
      ),
    );
  }

  Widget _buildOverviewTab() {
    final a = _analytics;

    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text('Campus Placement Analytics', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
          const SizedBox(height: 14),

          // Metrics grid
          GridView.count(
            crossAxisCount: 2,
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            crossAxisSpacing: 12,
            mainAxisSpacing: 12,
            childAspectRatio: 1.5,
            children: [
              _buildMetricCard('Total Students', (a?.totalStudents ?? 0).toString(), Icons.people, Colors.blue),
              _buildMetricCard('Registered / Claimed', (a?.registeredStudents ?? 0).toString(), Icons.how_to_reg, Colors.indigo),
              _buildMetricCard('Active Drives', (a?.activeDrives ?? 0).toString(), Icons.work, Colors.amber),
              _buildMetricCard('Offers Extended', (a?.totalOffers ?? 0).toString(), Icons.emoji_events, Colors.green),
            ],
          ),

          const SizedBox(height: 24),
          const Text('Recent Portal Activity', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
          const SizedBox(height: 10),

          // Audit logs
          if (_logs.isEmpty)
            const Text('No recent logs available.', style: TextStyle(color: Colors.grey))
          else
            Card(
              elevation: 0,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(14),
                side: BorderSide(color: Colors.grey.shade200),
              ),
              color: Colors.white,
              child: ListView.separated(
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                itemCount: _logs.take(8).length,
                separatorBuilder: (_, _) => const Divider(height: 1),
                itemBuilder: (context, i) {
                  final log = _logs[i];
                  return ListTile(
                    dense: true,
                    leading: const Icon(Icons.history, size: 20, color: Color(0xFF1E293B)),
                    title: Text(log.action.replaceAll('_', ' '), style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
                    subtitle: Text(log.actorEmail ?? '', style: const TextStyle(fontSize: 11)),
                    trailing: Text(
                      DateFormat('d MMM, h:mm a').format(log.createdAt),
                      style: TextStyle(fontSize: 11, color: Colors.grey.shade500),
                    ),
                  );
                },
              ),
            ),
        ],
      ),
    );
  }

  Widget _buildMetricCard(String title, String val, IconData icon, MaterialColor color) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: Colors.grey.shade200),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: Text(
                  title,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(fontSize: 11, color: Colors.grey.shade600, fontWeight: FontWeight.w500),
                ),
              ),
              const SizedBox(width: 4),
              Icon(icon, size: 18, color: color.shade700),
            ],
          ),
          Text(val, style: TextStyle(fontSize: 22, fontWeight: FontWeight.bold, color: color.shade900)),
        ],
      ),
    );
  }

  Widget _buildDrivesTab() {
    if (_drives.isEmpty) {
      return const EmptyState(
        icon: Icons.business_center_outlined,
        title: 'No Placement Drives',
        message: 'Tap "New Drive" below to publish the first campus placement drive.',
      );
    }

    return ListView.separated(
      padding: const EdgeInsets.all(16),
      itemCount: _drives.length,
      separatorBuilder: (_, _) => const SizedBox(height: 12),
      itemBuilder: (context, i) {
        final d = _drives[i];
        return Card(
          elevation: 0,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(14),
            side: BorderSide(color: Colors.grey.shade200),
          ),
          color: Colors.white,
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Expanded(
                      child: Text(
                        d.jobRole,
                        style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                      decoration: BoxDecoration(
                        color: d.isActive ? Colors.green.shade50 : Colors.red.shade50,
                        borderRadius: BorderRadius.circular(6),
                      ),
                      child: Text(
                        d.isActive ? 'Active' : 'Closed',
                        style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: d.isActive ? Colors.green.shade800 : Colors.red.shade800),
                      ),
                    ),
                  ],
                ),
                Text(d.companyName, style: TextStyle(fontSize: 13, color: Colors.grey.shade600)),
                const SizedBox(height: 10),
                Text(
                  'Package: ${d.package} LPA • Min CGPA: ${d.minCgpa} • Branches: ${d.allowedBranches.join(", ")}',
                  style: const TextStyle(fontSize: 12),
                ),
                const SizedBox(height: 6),
                Text(
                  'Assigned Recruiter: ${d.recruiterName ?? "Unassigned"}',
                  style: TextStyle(fontSize: 12, color: Colors.indigo.shade800, fontWeight: FontWeight.w500),
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  Widget _buildStudentsTab() {
    final filtered = _students.where((s) {
      final nameMatches = s.name.toLowerCase().contains(_studentQuery.toLowerCase()) ||
          (s.profile?.rollNumber ?? '').toLowerCase().contains(_studentQuery.toLowerCase());
      final deptMatches = _selectedDept == 'ALL' || s.profile?.department == _selectedDept;
      return nameMatches && deptMatches;
    }).toList();

    return Column(
      children: [
        Container(
          padding: const EdgeInsets.all(16),
          color: Colors.white,
          child: Column(
            children: [
              TextField(
                decoration: const InputDecoration(
                  hintText: 'Search by student name or roll number…',
                  prefixIcon: Icon(Icons.search),
                  border: OutlineInputBorder(),
                  contentPadding: EdgeInsets.symmetric(vertical: 10, horizontal: 12),
                ),
                onChanged: (v) => setState(() => _studentQuery = v),
              ),
              const SizedBox(height: 10),
              SingleChildScrollView(
                scrollDirection: Axis.horizontal,
                child: Row(
                  children: ['ALL', 'CSE', 'IT', 'ECE', 'EEE', 'MECH', 'CIVIL'].map((dept) {
                    final sel = _selectedDept == dept;
                    return Padding(
                      padding: const EdgeInsets.only(right: 6),
                      child: ChoiceChip(
                        label: Text(dept, style: TextStyle(fontSize: 11, fontWeight: sel ? FontWeight.bold : FontWeight.normal)),
                        selected: sel,
                        onSelected: (_) => setState(() => _selectedDept = dept),
                      ),
                    );
                  }).toList(),
                ),
              ),
            ],
          ),
        ),
        const Divider(height: 1),
        Expanded(
          child: filtered.isEmpty
              ? const EmptyState(
                  icon: Icons.people_outline,
                  title: 'No Students Found',
                  message: 'No student records match the search filter.',
                )
              : ListView.separated(
                  padding: const EdgeInsets.all(16),
                  itemCount: filtered.length,
                  separatorBuilder: (_, _) => const SizedBox(height: 10),
                  itemBuilder: (context, i) {
                    final s = filtered[i];
                    final p = s.profile;

                    return Card(
                      elevation: 0,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(12),
                        side: BorderSide(color: Colors.grey.shade200),
                      ),
                      color: Colors.white,
                      child: ListTile(
                        leading: CircleAvatar(
                          backgroundColor: s.isRegistered ? Colors.green.shade100 : Colors.amber.shade100,
                          child: Icon(
                            s.isRegistered ? Icons.check : Icons.hourglass_top,
                            color: s.isRegistered ? Colors.green.shade800 : Colors.amber.shade900,
                            size: 18,
                          ),
                        ),
                        title: Text(s.name, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
                        subtitle: Text(
                          '${p?.rollNumber ?? "No roll"} • ${p?.department ?? "N/A"} • CGPA: ${p?.cgpa != null ? p!.cgpa!.toStringAsFixed(1) : "N/A"}',
                          style: const TextStyle(fontSize: 12),
                        ),
                        trailing: Container(
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                          decoration: BoxDecoration(
                            color: s.isRegistered ? Colors.green.shade50 : Colors.amber.shade50,
                            borderRadius: BorderRadius.circular(6),
                          ),
                          child: Text(
                            s.isRegistered ? 'Claimed' : 'Unclaimed',
                            style: TextStyle(
                              fontSize: 10,
                              fontWeight: FontWeight.bold,
                              color: s.isRegistered ? Colors.green.shade800 : Colors.amber.shade900,
                            ),
                          ),
                        ),
                      ),
                    );
                  },
                ),
        ),
      ],
    );
  }

  Widget _buildRecruitersTab() {
    if (_recruiters.isEmpty) {
      return const EmptyState(
        icon: Icons.badge_outlined,
        title: 'No Recruiters Created',
        message: 'Tap "Add Recruiter" to create recruiter login accounts.',
      );
    }

    return ListView.separated(
      padding: const EdgeInsets.all(16),
      itemCount: _recruiters.length,
      separatorBuilder: (_, _) => const SizedBox(height: 10),
      itemBuilder: (context, i) {
        final r = _recruiters[i];
        return Card(
          elevation: 0,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(12),
            side: BorderSide(color: Colors.grey.shade200),
          ),
          color: Colors.white,
          child: ListTile(
            leading: CircleAvatar(
              backgroundColor: const Color(0xFF0F766E).withValues(alpha: 0.1),
              child: const Icon(Icons.business, color: Color(0xFF0F766E)),
            ),
            title: Text(r.name, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
            subtitle: Text('${r.company ?? "Recruiter"} • ${r.email}', style: const TextStyle(fontSize: 12)),
          ),
        );
      },
    );
  }
}
