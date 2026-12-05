// Genera el carné de vacunación en PDF (se carga solo cuando se pide, para no
// hacer más pesada la app).
import { jsPDF } from 'jspdf'
import { autoTable } from 'jspdf-autotable'
import QRCode from 'qrcode'
import { age, formatDate, isActiveMed, vaccineStatus } from '../utils.js'
import { imageSize, urlToDataUrl } from './image.js'

const SAGE = [95, 122, 66]
const SAGE_LIGHT = [169, 191, 142]
const CHARCOAL = [58, 58, 58]
const GRAY = [110, 116, 106]
const STATUS_COLOR = { ok: [26, 127, 55], warn: [154, 92, 0], danger: [176, 42, 31], neutral: GRAY }

async function shrink(dataUrl, maxWidth) {
  const img = new Image()
  img.src = dataUrl
  await img.decode()
  const scale = Math.min(1, maxWidth / img.naturalWidth)
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(img.naturalWidth * scale)
  canvas.height = Math.round(img.naturalHeight * scale)
  canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/png')
}

export async function downloadVaccineCard(pet, publicUrl) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true })
  const W = doc.internal.pageSize.getWidth()
  const H = doc.internal.pageSize.getHeight()
  const M = 16

  // Encabezado: logo + título
  // Logo reducido a 600 px: en el PDF se ve igual de nítido y pesa mucho menos
  const logo = await shrink(await urlToDataUrl('/brand/logo.png'), 600)
  const { width: lw, height: lh } = await imageSize(logo)
  const logoW = 42
  doc.addImage(logo, 'PNG', M, 12, logoW, (logoW * lh) / lw, 'logo', 'FAST')
  doc.setTextColor(...CHARCOAL)
  doc.setFont('helvetica', 'bold').setFontSize(20)
  doc.text('Carné de vacunación', W - M, 24, { align: 'right' })
  doc.setFont('helvetica', 'normal').setFontSize(9).setTextColor(...GRAY)
  doc.text(`Emitido el ${formatDate(new Date(), { day: 'numeric', month: 'long', year: 'numeric' })}`, W - M, 30, { align: 'right' })
  doc.setDrawColor(...SAGE_LIGHT).setLineWidth(0.8)
  doc.line(M, 42, W - M, 42)

  // Datos de la mascota
  let y = 52
  let textX = M
  if (pet.photo) {
    doc.addImage(pet.photo, 'JPEG', M, y - 4, 30, 30)
    textX = M + 36
  }
  doc.setTextColor(...CHARCOAL).setFont('helvetica', 'bold').setFontSize(18)
  doc.text(pet.name, textX, y + 2)
  doc.setFont('helvetica', 'normal').setFontSize(10)
  const facts = [
    ['Especie', pet.species || 'Perro'],
    ['Raza', pet.breed || '-'],
    ['Sexo', [pet.sex, pet.sterilized && 'esterilizado(a)'].filter(Boolean).join(', ') || '-'],
    ['Nacimiento', pet.birthDate ? `${formatDate(pet.birthDate)} (${age(pet.birthDate)})` : '-'],
    ['Microchip', pet.microchip || '-'],
    ['Responsable', [pet.owner?.name, pet.owner?.phone].filter(Boolean).join(' - ') || '-'],
    ['Veterinaria', pet.clinic || '-'],
  ]
  facts.forEach(([label, value], i) => {
    const col = i % 2
    const row = Math.floor(i / 2)
    const x = textX + col * ((W - M - textX) / 2)
    const fy = y + 10 + row * 6
    doc.setTextColor(...GRAY).text(`${label}:`, x, fy)
    doc.setTextColor(...CHARCOAL).text(String(value), x + 24, fy, { maxWidth: (W - M - textX) / 2 - 26 })
  })
  y += 10 + Math.ceil(facts.length / 2) * 6 + 4

  if (pet.allergies?.length) {
    doc.setFillColor(251, 230, 228).roundedRect(M, y, W - 2 * M, 9, 2, 2, 'F')
    doc.setTextColor(176, 42, 31).setFont('helvetica', 'bold').text('Alergias:', M + 4, y + 6)
    doc.setFont('helvetica', 'normal').text(pet.allergies.join(', '), M + 22, y + 6)
    y += 14
  }

  // Tabla de vacunas
  const tableStyle = {
    theme: 'grid',
    styles: { font: 'helvetica', fontSize: 10, cellPadding: 3, textColor: CHARCOAL, lineColor: [226, 229, 222] },
    headStyles: { fillColor: SAGE, textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [246, 248, 242] },
    margin: { left: M, right: M },
  }
  doc.setTextColor(...CHARCOAL).setFont('helvetica', 'bold').setFontSize(13)
  doc.text('Vacunas aplicadas', M, y + 4)
  autoTable(doc, {
    ...tableStyle,
    startY: y + 8,
    head: [['Vacuna', 'Aplicada', 'Próxima dosis', 'Estado']],
    body: pet.vaccines.length
      ? pet.vaccines.map((v) => {
          const s = vaccineStatus(v.nextDose)
          return [v.name, formatDate(v.givenAt), v.nextDose ? formatDate(v.nextDose) : '-', { content: s.label, styles: { textColor: STATUS_COLOR[s.kind], fontStyle: 'bold' } }]
        })
      : [[{ content: 'Sin vacunas registradas', colSpan: 4, styles: { halign: 'center', textColor: GRAY } }]],
  })
  y = doc.lastAutoTable.finalY + 10

  const meds = (pet.medications || []).filter(isActiveMed)
  if (meds.length) {
    doc.setFont('helvetica', 'bold').setFontSize(13).text('Tratamientos activos', M, y)
    autoTable(doc, {
      ...tableStyle,
      startY: y + 4,
      head: [['Medicamento', 'Dosis', 'Frecuencia', 'Hasta']],
      body: meds.map((m) => [m.name, m.dose || '-', m.frequency || '-', m.endDate ? formatDate(m.endDate) : 'Sin fecha de fin']),
    })
    y = doc.lastAutoTable.finalY + 10
  }

  // QR a la ficha pública
  if (publicUrl) {
    const qr = await QRCode.toDataURL(publicUrl, { margin: 1, width: 300, color: { dark: '#2D3428' } })
    const size = 32
    const qy = Math.min(Math.max(y, H - 62), H - 52)
    doc.addImage(qr, 'PNG', W - M - size, qy, size, size)
    doc.setFont('helvetica', 'normal').setFontSize(9).setTextColor(...GRAY)
    doc.text(['Escanea para ver la', 'ficha en línea'], W - M - size - 4, qy + 14, { align: 'right' })
  }

  // Pie de página
  doc.setDrawColor(...SAGE_LIGHT).setLineWidth(0.4).line(M, H - 16, W - M, H - 16)
  doc.setFontSize(8).setTextColor(...GRAY)
  doc.text('Vigor & Vitality - Pets Health · Este carné no reemplaza el certificado oficial de tu veterinaria.', W / 2, H - 10, { align: 'center' })

  const slug = pet.name.normalize('NFD').replace(/[^\w]+/g, '-').toLowerCase()
  doc.save(`carne-vacunas-${slug}.pdf`)
}
