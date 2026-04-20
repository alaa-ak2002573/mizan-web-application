import prisma from "@/lib/prisma";
export async function getSemesters() {
  return await prisma.semester.findMany({
    orderBy: {
      label: "asc", 
    },
  });
}

export async function getDefaultSemesterId() {
  const defaultSemester = await prisma.semester.findFirst({
    where: {
      isDefault: true,
    },
  });

  return defaultSemester?.id || null;
}
