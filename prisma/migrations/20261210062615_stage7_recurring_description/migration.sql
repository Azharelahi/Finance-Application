/*
  Warnings:

  - Added the required column `description` to the `recurring_rule` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "recurring_rule" ADD COLUMN     "description" VARCHAR(240) NOT NULL;
