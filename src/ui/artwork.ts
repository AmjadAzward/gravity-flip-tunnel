export function artwork(score = '', subtitle = 'ONE TAP   /   FLIP GRAVITY') {
  const canvas = document.createElement('canvas')
  canvas.width = 1200
  canvas.height = 630
  const c = canvas.getContext('2d')!
  c.fillStyle = '#0b0826'
  c.fillRect(0, 0, 1200, 630)
  c.translate(600, 315)
  c.lineWidth = 4
  for (let i = 0; i < 16; i++) {
    c.rotate(Math.PI / 8)
    c.strokeStyle = i % 2 ? '#55318c' : '#127782'
    c.beginPath()
    c.moveTo(210, 0)
    c.lineTo(740, 0)
    c.stroke()
    c.beginPath()
    for (let j = 0; j <= 16; j++)
      c.lineTo(380 * Math.cos((j * Math.PI) / 8), 380 * Math.sin((j * Math.PI) / 8))
    c.stroke()
  }
  c.transform(1, 0, -0.14, 1, 0, 0)
  c.textAlign = 'center'
  c.shadowBlur = 24
  function line(s: string, y: number, size: number, color: string) {
    c.shadowColor = '#642aff'
    c.fillStyle = color
    c.font = '1000 ' + size + 'px Arial'
    c.fillText(s, 0, y, 1090)
  }
  line('GRAVITY FLIP', score ? -135 : -30, 119, 'white')
  line('T U N N E L', score ? -60 : 72, 68, '#ff71e9')
  if (score) line(score + ' PTS', 112, 144, '#55faff')
  line(subtitle, 219, 39, '#55faff')
  return canvas
}
