import prisma from "@/lib/prisma";
import sectionRepo from "@/app/_repo/SectionRepo";
import { capitalize } from "@/app/actions/utils";

class AssessmentRepo {
  async getAssessmentTypes() {
    return await prisma.assessmentType.findMany();
  }

  async getAssessmentById(id) {
    return await prisma.assessment.findUnique({
      where: {  id: parseInt(id)},
      include: {
        section: true,
        type: true,
      },
    });
  }

  async getAssessmentsBySection(sectionCRN) {
    return await prisma.assessment.findMany({
      where: { sectionCRN },
      include: {
        section: true,
        type: true,
      },
      orderBy: {
        dueDate: "asc",
      },
    });
  }


  async countAssessmentsByType(sectionCRN, typeId) {
    return await prisma.assessment.count({
      where: {
        sectionCRN,
        typeId,
      },
    });
  }


  async countAssessmentsByDueDate(sectionCRN, dueDate) {
    return await prisma.assessment.count({
      where: {
        sectionCRN,
        dueDate: new Date(dueDate),
      },
    });
  }


  async #getUserAssessments(user, semesterId) {
    return await prisma.assessment.findMany({
      where: {
        section: {
          crn: { in: user.registeredSections.map(s => s.crn) },
          semesterId: semesterId,
        },
      },
      include: {
        section: true,
        type: true,
      },
      orderBy: {
        dueDate: "asc",
      },
    });
  }

async getAssessments(user, semesterId, sectionCRN) {
   if (!user) {
    throw new Error("User is not authenticated");
  }

  // Determine if the user is an instructor
  const isInstructor = user.role === "Instructor";

  let crns = [];
  if (sectionCRN && sectionCRN !== "all") {
    crns = [sectionCRN];
  }

  else if (user.role === "Student" && user.registeredSections) {
    crns = user.registeredSections.map(s => s.crn);
  }
  // Case: User is an instructor and has sections for the semester
  else if (isInstructor) {
    const sections = await prisma.section.findMany({
      where: {
        instructorId: user.id,
        semesterId,
      },
      select: { crn: true },
    });
    crns = sections.map(s => s.crn);
  }
  else if (user.role === "Coordinator") {
  const sections = await prisma.section.findMany({
    where: {
      program: user.program,
      semesterId,
    },
    select: { crn: true },
  });
  crns = sections.map(s => s.crn);
  }

  // Fetch assessments based on CRNs and semesterId
  const assessments = await prisma.assessment.findMany({
    where: {
      sectionCRN: { in: crns },
      section: {
        semesterId: semesterId,
      },
    },
    include: {
      section: true,
      type: true,
    },
    orderBy: {
      dueDate: "asc",
    },
  });
  return assessments.map((assessment) => ({
    ...assessment,
    isInstructor, 
    type: assessment.type.label, 
    typeId: assessment.type.id, 
  }));
}


  async addAssessment(assessment) {
  if (assessment.type && !assessment.typeId) {
    assessment.typeId = assessment.type;
  }

  const newAssessment = await prisma.assessment.create({
    data: {
      title: assessment.title,
      sectionCRN: assessment.sectionCRN,
      typeId: assessment.typeId,  
      dueDate: new Date(assessment.dueDate),
      effortHours: assessment.effortHours,
      weight: assessment.weight,
    },
  });

  return newAssessment;
}

  async updateAssessment(assessment) {
  if (assessment.type && !assessment.typeId) {
    assessment.typeId = assessment.type;
    delete assessment.type;
  }

  const updated = await prisma.assessment.update({
    where: { id: assessment.id },
    data: {
      title: assessment.title,
      sectionCRN: assessment.sectionCRN,
      typeId: assessment.typeId, 
      dueDate: new Date(assessment.dueDate),
      effortHours: assessment.effortHours,
      weight: assessment.weight,
    },
  });

  return updated;
}

  async deleteAssessment(id) {
    await prisma.assessment.delete({
      where: {
        id,
      },
    });
  }

  async generateAssessmentTitle(sectionCRN, type) {
    const count = (await this.countAssessmentsByType(sectionCRN, type)) + 1;
    return type === "project"
      ? `Project Phase ${count}`
      : `${capitalize(type)} ${count}`;
  }

async getAssessmentSummary(user, semesterId) {
  let crns = [];

  if (user.role === "Student" && user.registeredSections) {
    crns = user.registeredSections.map((s) => s.crn);
  } else if (user.role === "Instructor") {
    const sections = await prisma.section.findMany({
      where: {
        instructorId: user.id,
        semesterId,
      },
      select: { crn: true },
    });
    crns = sections.map(s => s.crn);
  } else if (user.role === "Coordinator") {
    const sections = await prisma.section.findMany({
      where: {
        program: user.program,
        semesterId,
      },
      select: { crn: true },
    });
    crns = sections.map(s => s.crn);
  }

  if (crns.length === 0) return [];

  const assessments = await prisma.assessment.findMany({
    where: {
      sectionCRN: { in: crns },
      section: { semesterId },
    },
    include: {
      section: true,
      type: true,
    },
  });

  const summary = assessments.reduce((acc, assessment) => {
    const key = `${assessment.sectionCRN}-${assessment.typeId}`;

    if (!acc[key]) {
      acc[key] = {
        sectionCRN: assessment.sectionCRN,
        courseName: `${assessment.section.courseCode} - ${assessment.section.courseName}`,
        type: assessment.typeId,
        count: 0,
        effortHours: 0,
      };
    }

    acc[key].count += 1;
    acc[key].effortHours += assessment.effortHours;
    return acc;
  }, {});

  return Object.values(summary);
}
}

export default new AssessmentRepo();