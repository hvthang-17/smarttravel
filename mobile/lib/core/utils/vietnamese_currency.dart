String formatVndAmount(int amount) {
  final digits = amount.toString();
  final start = amount < 0 ? 1 : 0;
  final formatted = StringBuffer(start == 1 ? '-' : '');
  for (var index = start; index < digits.length; index++) {
    if (index > start && (digits.length - index) % 3 == 0) {
      formatted.write('.');
    }
    formatted.write(digits[index]);
  }
  return formatted.toString();
}
