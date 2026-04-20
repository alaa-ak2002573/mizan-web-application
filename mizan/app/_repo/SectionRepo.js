import prisma from "@/lib/prisma";
class SectionRepo {
  async getSectionById(sectionCRN) {
    return await prisma.section.findUnique({
      where: { crn: sectionCRN },
    });
  }

async getSections(user, semesterId) {
  console.log("SectionRepo.getSections - Semester ID:", semesterId);

  const isInstructor = user.role === "Instructor";
  const isStudent = user.role === "Student";
  const isCoordinator = user.role === "Coordinator";

  if (!user) return [];

  if (isStudent) {
    return await prisma.section.findMany({
      where: {
        crn: { in: user.registeredSections.map(s => s.crn) },
        semesterId,
      },
      orderBy: { courseCode: "asc" },
    });
  }

  if (isInstructor) {
    return await prisma.section.findMany({
      where: {
        instructorId: user.id,
        semesterId,
      },
      orderBy: { courseCode: "asc" },
    });
  }

  if (isCoordinator) {
    return await prisma.section.findMany({
      where: {
        program: user.program,
        semesterId,
      },
      orderBy: { courseCode: "asc" },
    });
  }

  return [];
}
}

export default new SectionRepo();
