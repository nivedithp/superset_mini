import 'package:flutter/material.dart';

class StatusBadge extends StatelessWidget {
  final String status;
  final bool isSmall;

  const StatusBadge({
    super.key,
    required this.status,
    this.isSmall = false,
  });

  @override
  Widget build(BuildContext context) {
    Color bg;
    Color fg;
    IconData icon;

    switch (status.toLowerCase()) {
      case 'offered':
        bg = Colors.green.shade50;
        fg = Colors.green.shade800;
        icon = Icons.check_circle_rounded;
        break;
      case 'interview':
        bg = Colors.purple.shade50;
        fg = Colors.purple.shade800;
        icon = Icons.event_available_rounded;
        break;
      case 'oa':
        bg = Colors.amber.shade50;
        fg = Colors.amber.shade900;
        icon = Icons.quiz_rounded;
        break;
      case 'shortlisted':
        bg = Colors.blue.shade50;
        fg = Colors.blue.shade800;
        icon = Icons.trending_up_rounded;
        break;
      case 'rejected':
        bg = Colors.red.shade50;
        fg = Colors.red.shade800;
        icon = Icons.cancel_rounded;
        break;
      case 'applied':
      default:
        bg = Colors.indigo.shade50;
        fg = Colors.indigo.shade800;
        icon = Icons.assignment_turned_in_rounded;
        break;
    }

    return Container(
      padding: EdgeInsets.symmetric(
        horizontal: isSmall ? 8 : 12,
        vertical: isSmall ? 4 : 6,
      ),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: fg.withValues(alpha: 0.3)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: isSmall ? 12 : 15, color: fg),
          const SizedBox(width: 4),
          Text(
            status,
            style: TextStyle(
              color: fg,
              fontSize: isSmall ? 11 : 12,
              fontWeight: FontWeight.w600,
            ),
          ),
        ],
      ),
    );
  }
}
