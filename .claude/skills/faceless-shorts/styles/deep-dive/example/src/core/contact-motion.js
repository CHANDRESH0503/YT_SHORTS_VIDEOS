/**
 * A sphere drops toward a horizontal surface (meters and seconds), rebounds
 * with decreasing vertical speed, then rolls to rest along +X. Evaluate at
 * any time. Horizontal speed stays constant until rolling resistance takes over.
 */
export function dropAndRoll({
  release = 0, height, radius, speed, restitution = 0.42,
  rebounds = 2, deceleration = 0.8, gravity = 9.81,
}) {
  if (![release, height, radius, speed, restitution, deceleration, gravity].every(Number.isFinite)
    || release < 0 || height <= 0 || radius <= 0 || speed < 0 || restitution < 0 || restitution >= 1
    || !Number.isInteger(rebounds) || rebounds < 0 || deceleration <= 0 || gravity <= 0) {
    throw new RangeError('Expected a positive drop height, radius, gravity and deceleration, with a valid release and rebound configuration');
  }

  const firstImpact = Math.sqrt(2 * height / gravity);
  const contacts = [firstImpact];
  const arcs = [];
  let upwardSpeed = gravity * firstImpact;
  for (let i = 0; i < rebounds; i++) {
    upwardSpeed *= restitution;
    if (upwardSpeed === 0) break;
    const start = contacts.at(-1);
    arcs.push({ start, upwardSpeed });
    contacts.push(start + (2 * upwardSpeed) / gravity);
  }
  const rollingStart = contacts.at(-1);
  const rollingDuration = speed / deceleration;
  return {
    contacts: contacts.map((time) => release + time),
    stop: release + rollingStart + rollingDuration,
    sample(time) {
      const elapsed = Math.max(0, time - release);
      let lift = 0;
      if (elapsed < firstImpact) {
        lift = height - 0.5 * gravity * elapsed ** 2;
      } else if (elapsed < rollingStart) {
        const arc = arcs.findLast(({ start }) => start <= elapsed);
        const sinceContact = elapsed - arc.start;
        lift = upwardHeight(arc.upwardSpeed, sinceContact, gravity);
      }
      const rolling = Math.min(rollingDuration, Math.max(0, elapsed - rollingStart));
      const distance = speed * (Math.min(elapsed, rollingStart) + rolling) - 0.5 * deceleration * rolling ** 2;
      return { x: distance, y: radius + lift, angle: -distance / radius };
    },
  };
}

function upwardHeight(speed, time, gravity) {
  return Math.max(0, time * (speed - 0.5 * gravity * time));
}
