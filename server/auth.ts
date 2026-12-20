import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyRegistrationResponse,
  verifyAuthenticationResponse,
} from '@simplewebauthn/server'
import { randomUUID } from 'node:crypto'
import { db } from './session.js'
export async function begin(kind: string, rpID: string) {
  const options =
    kind === 'register'
      ? await generateRegistrationOptions({
          rpID,
          rpName: 'Gravity Flip Tunnel',
          userName: 'Pilot ' + randomUUID().slice(0, 8),
          authenticatorSelection: { residentKey: 'required', userVerification: 'required' },
        })
      : await generateAuthenticationOptions({ rpID, userVerification: 'required' })
  const sql = db()
  await sql.transaction([
    sql`delete from pilot_challenges where expires<now()`,
    sql`delete from pilot_sessions where expires<now()`,
    sql`insert into pilot_challenges(challenge,kind) values(${options.challenge},${kind})`,
  ])
  return options
}
export async function authenticate(body: Record<string, any>, origin: string) {
  const sql = db()
  if (body.kind === 'clerk') {
    const { verifyToken } = await import('@clerk/backend')
    const user = await verifyToken(body.jwt, {
      secretKey: process.env.CLERK_SECRET_KEY!,
      authorizedParties: [origin],
    })
    if (!user.sub || !user.sid || user.azp !== origin) throw Error()
    const [pilot] =
      await sql`insert into pilots(identity_key) values(${'clerk:' + user.sub}) on conflict(identity_key) do update set identity_key=excluded.identity_key returning id`
    return pilot.id
  }
  const [challenge] =
    await sql`delete from pilot_challenges where challenge=${body.challenge} and kind=${body.kind} and expires>now() returning challenge`
  if (!challenge) throw Error()
  const args = {
    expectedOrigin: origin,
    expectedRPID: new URL(origin).hostname,
    expectedChallenge: challenge.challenge,
    requireUserVerification: true,
  }
  if (body.kind === 'register') {
    const result = await verifyRegistrationResponse({ ...args, response: body.response })
    if (!result.verified || !result.registrationInfo) throw Error()
    const c = result.registrationInfo.credential
    const [pilot] =
      await sql`insert into pilots(identity_key,credential) values(${'key:' + c.id},${JSON.stringify({ key: Buffer.from(c.publicKey).toString('base64'), counter: c.counter })}::jsonb) returning id`
    return pilot.id
  }
  const [pilot] =
    await sql`select id,credential from pilots where identity_key=${'key:' + body.response.id}`
  if (!pilot) throw Error()
  const { key, counter } = pilot.credential
  const result = await verifyAuthenticationResponse({
    ...args,
    response: body.response,
    credential: {
      id: body.response.id,
      counter,
      publicKey: new Uint8Array(Buffer.from(key, 'base64')),
    },
  })
  if (!result.verified) throw Error()
  const [updated] =
    await sql`update pilots set credential=${JSON.stringify({ key, counter: result.authenticationInfo.newCounter })}::jsonb where id=${pilot.id} and (credential->>'counter')::bigint=${counter} returning id`
  if (!updated) throw Error()
  return pilot.id
}
