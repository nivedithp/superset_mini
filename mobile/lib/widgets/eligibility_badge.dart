import 'package:flutter/material.dart';

class EligibilityBadge extends StatelessWidget {
  final bool isEligible;
  final List<String> reasons;

  const EligibilityBadge({
    super.key,
    required this.isEligible,
    this.reasons = const [],
  });

  @override
  Widget build(BuildContext context) {
    if (isEligible) {
      return Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
        decoration: BoxDecoration(
          color: const Color(0xFFE8F5E9),
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: Colors.green.shade300),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(Icons.check_circle, size: 14, color: Colors.green.shade800),
            const SizedBox(width: 4),
            Text(
              'Eligible',
              style: TextStyle(
                color: Colors.green.shade800,
                fontSize: 12,
                fontWeight: FontWeight.bold,
              ),
            ),
          ],
        ),
      );
    }

    return Tooltip(
      message: reasons.isNotEmpty ? reasons.join(' • ') : 'Criteria not met',
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
        decoration: BoxDecoration(
          color: Colors.orange.shade50,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: Colors.orange.shade300),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(Icons.info_outline, size: 14, color: Colors.orange.shade900),
            const SizedBox(width: 4),
            Text(
              'Not Eligible',
              style: TextStyle(
                color: Colors.orange.shade900,
                fontSize: 12,
                fontWeight: FontWeight.bold,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
