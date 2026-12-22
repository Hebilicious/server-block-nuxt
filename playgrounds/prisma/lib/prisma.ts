import { PrismaLibSql } from "@prisma/adapter-libsql"
import PrismaClientPkg from "@prisma/client"

const PrismaClient = PrismaClientPkg.PrismaClient

const adapter = new PrismaLibSql({ url: process.env.DATABASE_URL! })
const prisma = new PrismaClient({ adapter })

export {
  prisma
}
