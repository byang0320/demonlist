import { prisma } from '@/lib/db'

export async function getAdminNotes() {
  const notes = await prisma.adminNote.findUnique({
    where: { id: 'global' },
    select: { content: true },
  })

  return notes?.content ?? ''
}
