"""Drive the setup command through a real pseudo-terminal without exposing test passwords."""
import os, pty, select, signal, time

password = os.environ['INTERACTIVE_TEST_PASSWORD']
mismatch = os.environ.get('INTERACTIVE_TEST_MISMATCH') == 'true'
env = dict(os.environ)
for key in ['ADMIN_EMAIL', 'ADMIN_NAME', 'ADMIN_PASSWORD', 'INTERACTIVE_TEST_PASSWORD', 'INTERACTIVE_TEST_MISMATCH']:
    env.pop(key, None)
pid, descriptor = pty.fork()
if pid == 0:
    os.execvpe('node', ['node', '--import', 'tsx', 'scripts/create-admin.ts'], env)

steps = [
    (b'Administrator email: ', b'interactive-admin@example.invalid\n'),
    (b'Administrator name: ', b'Interactive setup verification\n'),
    ('New password (14–256 characters): '.encode(), (password+'\n').encode()),
    (b'Confirm new password: ', ((password+'-different') if mismatch else password).encode()+b'\n'),
]
captured = bytearray()
stage = 0
deadline = time.monotonic()+30
finished = False
try:
    while time.monotonic() < deadline:
        ready, _, _ = select.select([descriptor], [], [], 0.2)
        if ready:
            try:
                data = os.read(descriptor, 8192)
            except OSError:
                break
            if not data:
                break
            captured.extend(data)
            if stage < len(steps) and steps[stage][0] in captured:
                os.write(descriptor, steps[stage][1])
                stage += 1
    if stage != len(steps):
        raise RuntimeError('Interactive setup did not reach all expected prompts.')
    if password.encode() in captured:
        raise RuntimeError('Password input was echoed by the terminal.')
    # PTY EOF can arrive just before the operating system reports child exit.
    while True:
        waited, status = os.waitpid(pid, os.WNOHANG)
        if waited:
            break
        if time.monotonic() >= deadline:
            raise RuntimeError('Interactive setup did not exit in time.')
        time.sleep(0.02)
    finished = True
    code = os.waitstatus_to_exitcode(status)
    if mismatch:
        if code == 0 or b'Passwords do not match' not in captured:
            raise RuntimeError('Password confirmation mismatch was not rejected.')
    elif code != 0 or b'Initial administrator created for' not in captured:
        raise RuntimeError('Interactive setup did not create its test administrator.')
    print('PASS: interactive prompts, hidden password entry and confirmation validation.')
finally:
    os.close(descriptor)
    if not finished:
        try:
            os.kill(pid, signal.SIGTERM)
            os.waitpid(pid, 0)
        except ProcessLookupError:
            pass
