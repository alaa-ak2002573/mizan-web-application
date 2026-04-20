import { PrismaClient } from "@prisma/client";
import path from "path";
import fs from "fs-extra";

const prisma = new PrismaClient();

// SEED USERS
async function seedStudents() {
  const dataPath = path.join(process.cwd(), "data", "users.json");
  const students = await fs.readJSON(dataPath);

  for (const student of students) {
    await prisma.user.create({
      data: {
        id: student.id,
        firstName: student.firstName,
        lastName: student.lastName,
        email: student.email,
        password: student.password,
        role: student.role,
        program: student.program,
        registeredSections: student.registeredSections
        ? {
            connect: student.registeredSections.map(section => ({ crn: section.crn }))
          }
        : undefined
      }
    });
  }

  console.log("Users seeded");
}

// SEED SEMESTERS
async function seedSemesters() {
  const dataPath = path.join(process.cwd(), "data", "semesters.json");
  const semesters = await fs.readJSON(dataPath);

  for (const semester of semesters) {
    const normalizedId = semester.id.replace(" ", "-");

    await prisma.semester.create({
      data: {
        id: normalizedId,
        label: semester.label,
        isDefault: semester.isDefault
      }
    });
  }

  console.log("Semesters seeded");
}


// SEED SECTIONS
async function seedSections() {
  const dataPath = path.join(process.cwd(), "data", "sections.json");
  const sections = await fs.readJSON(dataPath);

  for (const section of sections) {
    await prisma.section.create({
      data: {
        crn: section.crn,
        courseCode: section.courseCode,
        courseName: section.courseName,
        creditHours: section.creditHours,
        instructorId: section.instructorId,
        program: section.program,
        semesterId: section.semester 
      }
    });
  }

  console.log("Sections seeded");
}

// SEED ASSESSMENT TYPES
async function seedAssessmentTypes() {
  const dataPath = path.join(process.cwd(), "data", "assessment-types.json");
  const types = await fs.readJSON(dataPath);

  for (const type of types) {
    await prisma.assessmentType.create({ data: type });
  }

  console.log("Assessment Types seeded");
}

// SEED ASSESSMENTS
async function seedAssessments() {
  const dataPath = path.join(process.cwd(), "data", "assessments.json");
  const assessments = await fs.readJSON(dataPath);

  for (const assessment of assessments) {
    await prisma.assessment.create({
      data: {
        title: assessment.title,
        dueDate: new Date(assessment.dueDate),
        effortHours: assessment.effortHours,
        weight: assessment.weight,
        section: {
          connect: {
            crn: assessment.sectionCRN
          }
        },
        type: {
          connect: {
            id: assessment.type
          }
        }
      }
    });
    
  }

  console.log("Assessments seeded ");
}


// SEED COMMENTS
async function seedComments() {
  const dataPath = path.join(process.cwd(), "data", "comments.json");
  const comments = await fs.readJSON(dataPath);

  for (const comment of comments) {
    await prisma.comment.create({
      data: {
        section: {
          connect: { crn: comment.sectionCRN }
        },
        author: {
          connect: { id: comment.authorId }
        },
        title: comment.title,
        content: comment.content,
        createdDate: new Date(comment.createdDate),
        replyToCommentId: comment.replyToCommentId || null,
        assessment: comment.assessmentId
          ? { connect: { id: comment.assessmentId } }
          : undefined,
      },
    });
  }

  console.log("Comments seeded");
}

// MAIN FUNCTION
async function main() {
  console.log("Start seeding...");

  await prisma.comment.deleteMany();
  await prisma.assessment.deleteMany();
  await prisma.assessmentType.deleteMany();
  await prisma.section.deleteMany();
  await prisma.semester.deleteMany();
  await prisma.user.deleteMany();

  await seedSemesters();
  await seedSections();
  await seedAssessmentTypes();
  await seedAssessments();
  await seedStudents();
  await seedComments();

  console.log("Seeding completed");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
