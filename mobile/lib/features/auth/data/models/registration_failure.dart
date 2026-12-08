class RegistrationFailure implements Exception {
  const RegistrationFailure(this.message);
  final String message;

  @override
  String toString() => message;
}
