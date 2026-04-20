import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

class UserRepo {
  // Get user by id
  async getUser(id) {
    const user = await prisma.user.findUnique({
      where: { id },
      include: { registeredSections: true },
    });
  
    if (!user) return null;
  
    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      program: user.program,
      registeredSections: user.registeredSections, 
    };
  }
  

  // Login (authenticate user by email + password)
  async login(email, password) {
    const user = await prisma.user.findUnique({
      where: { email },
      include: { registeredSections: true }
    });

    if (!user || user.password !== password) {
      throw new Error("Incorrect username or password.");
    }

    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      program: user.program,
      registeredSections: user.registeredSections
    };
  }

  // Get all users (optional)
  async getAllUsers() {
    return await prisma.user.findMany({
      orderBy: { id: "asc" }
    });
  }
}

export default new UserRepo();
