import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();
const password = "Crewlio@123";

function paymentSplit(totalAmount: number) {
  return {
    totalAmount,
    developerShare: totalAmount * 0.7,
    studentCashShare: totalAmount * 0.1,
    rewardPoolAmount: totalAmount * 0.05,
    platformCommission: totalAmount * 0.15
  };
}

function daysFromNow(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
}

async function resetDatabase() {
  await prisma.aIRequestLog.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.complaint.deleteMany();
  await prisma.commission.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.couponRedemption.deleteMany();
  await prisma.studentCoupon.deleteMany();
  await prisma.coupon.deleteMany();
  await prisma.pointsTransaction.deleteMany();
  await prisma.pointsWallet.deleteMany();
  await prisma.certificate.deleteMany();
  await prisma.portfolioItem.deleteMany();
  await prisma.portfolio.deleteMany();
  await prisma.developerWeeklyReport.deleteMany();
  await prisma.studentWeeklyReport.deleteMany();
  await prisma.taskReview.deleteMany();
  await prisma.taskSubmission.deleteMany();
  await prisma.projectTask.deleteMany();
  await prisma.attendance.deleteMany();
  await prisma.nightClass.deleteMany();
  await prisma.project.deleteMany();
  await prisma.studentSkill.deleteMany();
  await prisma.skill.deleteMany();
  await prisma.partnerProfile.deleteMany();
  await prisma.clientProfile.deleteMany();
  await prisma.developerProfile.deleteMany();
  await prisma.studentProfile.deleteMany();
  await prisma.user.deleteMany();
}

async function main() {
  if (process.env.NODE_ENV === "production") throw new Error("Demo seeding is disabled in production.");
  await resetDatabase();

  const passwordHash = await bcrypt.hash(password, 12);

  const admin = await prisma.user.create({
    data: {
      fullName: "Crewlio Admin",
      email: "admin@crewlio.in",
      phone: "9000000000",
      passwordHash,
      role: "ADMIN",
      status: "APPROVED"
    }
  });

  const skillNames = [
    ["Website Development", "Development"],
    ["Poster Design", "Design"],
    ["Video Editing", "Media"],
    ["SEO", "Marketing"],
    ["Content Writing", "Writing"],
    ["UI/UX Design", "Design"],
    ["Social Media Marketing", "Marketing"],
    ["Logo Design", "Design"]
  ] as const;

  const skills = await Promise.all(
    skillNames.map(([name, category]) =>
      prisma.skill.create({
        data: {
          name,
          category,
          description: `${name} practical Crewlio track`
        }
      })
    )
  );

  const studentSeed = [
    ["Aarav Reddy", "Andhra Pradesh", "CSE", "FIRST_YEAR"],
    ["Saanvi Sharma", "Telangana", "ECE", "SECOND_YEAR"],
    ["Vivaan Iyer", "Karnataka", "AI&DS", "THIRD_YEAR"],
    ["Ananya Nair", "Kerala", "IT", "FOURTH_YEAR"],
    ["Aditya Singh", "Uttar Pradesh", "Mechanical", "FIRST_YEAR"],
    ["Diya Patel", "Gujarat", "Civil", "SECOND_YEAR"],
    ["Arjun Rao", "Tamil Nadu", "EEE", "THIRD_YEAR"],
    ["Meera Das", "West Bengal", "CSE", "FOURTH_YEAR"],
    ["Kabir Khan", "Maharashtra", "IT", "FIRST_YEAR"],
    ["Ishita Jain", "Rajasthan", "ECE", "SECOND_YEAR"],
    ["Rohan Verma", "Delhi", "AI&DS", "THIRD_YEAR"],
    ["Nitya Prasad", "Bihar", "CSE", "FOURTH_YEAR"],
    ["Varun Menon", "Kerala", "Mechanical", "FIRST_YEAR"],
    ["Pooja Kulkarni", "Maharashtra", "Civil", "SECOND_YEAR"],
    ["Sai Teja", "Telangana", "EEE", "THIRD_YEAR"],
    ["Keerthi Reddy", "Andhra Pradesh", "IT", "FOURTH_YEAR"],
    ["Harsha Gowda", "Karnataka", "CSE", "FIRST_YEAR"],
    ["Tanvi Mehta", "Gujarat", "AI&DS", "SECOND_YEAR"],
    ["Nikhil Bansal", "Punjab", "ECE", "THIRD_YEAR"],
    ["Lavanya Rao", "Odisha", "CSE", "FOURTH_YEAR"]
  ] as const;

  const students = [];

  for (const [index, student] of studentSeed.entries()) {
    const [fullName, state, branch, btechYear] = student;
    const user = await prisma.user.create({
      data: {
        fullName,
        email: `student${index + 1}@crewlio.in`,
        phone: `91000000${String(index + 1).padStart(2, "0")}`,
        passwordHash,
        role: "STUDENT",
        status: "APPROVED",
        preferredLanguage: index % 3 === 0 ? "TELUGU" : "ENGLISH"
      }
    });

    const profile = await prisma.studentProfile.create({
      data: {
        userId: user.id,
        collegeName: `${state} Institute of Technology`,
        branch,
        btechYear,
        locationState: state,
        skillLevel: index % 3 === 0 ? "BEGINNER" : index % 3 === 1 ? "INTERMEDIATE" : "ADVANCED",
        githubLink: `https://github.com/crewlio-student-${index + 1}`,
        linkedInLink: `https://linkedin.com/in/crewlio-student-${index + 1}`,
        portfolioLink: `https://portfolio.crewlio.in/student-${index + 1}`,
        upiId: `student${index + 1}@upi`,
        learningProgress: 20 + (index % 6) * 10,
        portfolioCompletion: 25 + (index % 5) * 12
      }
    });

    await prisma.portfolio.create({
      data: {
        studentId: profile.id,
        aboutMe: `${fullName} is building a practical portfolio through Crewlio real project tasks.`,
        collegeDetails: `${state} Institute of Technology`,
        btechYear,
        branch,
        githubLink: `https://github.com/crewlio-student-${index + 1}`,
        linkedInLink: `https://linkedin.com/in/crewlio-student-${index + 1}`,
        completionPercentage: 25 + (index % 5) * 12
      }
    });

    const wallet = await prisma.pointsWallet.create({
      data: {
        studentId: profile.id,
        currentBalance: 250 + index * 15,
        totalEarned: 400 + index * 20,
        totalRedeemed: 150
      }
    });

    await prisma.pointsTransaction.create({
      data: {
        walletId: wallet.id,
        studentId: profile.id,
        type: "EARNED",
        points: 100,
        reason: "Approved real project task"
      }
    });

    await prisma.studentSkill.createMany({
      data: [
        { studentId: profile.id, skillId: skills[index % skills.length].id },
        { studentId: profile.id, skillId: skills[(index + 2) % skills.length].id }
      ],
      skipDuplicates: true
    });

    if (index < 8) {
      await prisma.certificate.create({
        data: {
          studentId: profile.id,
          title: index % 2 === 0 ? "Responsive Web Basics" : "Client Task Contributor",
          issuer: "Crewlio Mentor Verified",
          issuedAt: daysFromNow(-10 - index),
          fileUrl: `https://certificates.crewlio.in/student-${index + 1}.pdf`,
          verificationUrl: `https://verify.crewlio.in/student-${index + 1}`
        }
      });
    }

    students.push(profile);
  }

  const developerSeed = [
    ["Ravi PixelForge", "PixelForge Web Studio", ["Website Development", "UI/UX Design"], 6],
    ["Neha PosterLab", "PosterLab Creative", ["Poster Design", "Logo Design"], 5],
    ["Imran CutStudio", "CutStudio Media", ["Video Editing", "Social Media Marketing"], 7],
    ["Priya RankNest", "RankNest SEO", ["SEO", "Content Writing"], 4],
    ["Karthik ContentCart", "ContentCart Media", ["Content Writing", "Website Development"], 8]
  ] as const;

  const developers = [];

  for (const [index, dev] of developerSeed.entries()) {
    const [fullName, brandName, services, experienceYears] = dev;
    const user = await prisma.user.create({
      data: {
        fullName,
        email: `developer${index + 1}@crewlio.in`,
        phone: `92000000${String(index + 1).padStart(2, "0")}`,
        passwordHash,
        role: "DEVELOPER",
        status: "APPROVED"
      }
    });

    const profile = await prisma.developerProfile.create({
      data: {
        userId: user.id,
        brandName,
        instagramLink: `https://instagram.com/${brandName.toLowerCase().replaceAll(" ", "")}`,
        youtubeLink: `https://youtube.com/@${brandName.toLowerCase().replaceAll(" ", "")}`,
        websiteLink: `https://${brandName.toLowerCase().replaceAll(" ", "")}.in`,
        whatsappContact: `+91 98${index}0000000`,
        services: [...services],
        experienceYears,
        portfolioLinks: [`https://behance.net/${brandName.toLowerCase().replaceAll(" ", "")}`],
        availableTeachingTime: "9:00 PM - 10:30 PM",
        mentorCapacity: 12,
        upiId: `developer${index + 1}@upi`,
        verificationStatus: "APPROVED"
      }
    });

    developers.push(profile);
  }

  const clientSeed = [
    ["Spice Street Restaurant", "Restaurant", "Hyderabad"],
    ["BrightPath Coaching", "Coaching Center", "Vijayawada"],
    ["IronPulse Gym", "Gym", "Bengaluru"],
    ["UrbanWeave Clothing", "Clothing Store", "Chennai"],
    ["FreshFeast Chicken Center", "Chicken Center", "Guntur"],
    ["Campus Cafe", "Cafe", "Warangal"],
    ["StageSpark Events", "Event Organizer", "Pune"],
    ["QuickFix Local Services", "Local Services", "Delhi"]
  ] as const;

  const clients = [];

  for (const [index, client] of clientSeed.entries()) {
    const [businessName, type, location] = client;
    const user = await prisma.user.create({
      data: {
        fullName: `${businessName} Owner`,
        email: `client${index + 1}@crewlio.in`,
        phone: `93000000${String(index + 1).padStart(2, "0")}`,
        passwordHash,
        role: "CLIENT",
        status: "APPROVED"
      }
    });

    const profile = await prisma.clientProfile.create({
      data: {
        userId: user.id,
        businessName,
        ownerName: `${type} Owner`,
        contactPhone: `+91 97${index}0000000`,
        location,
        requirementsNote: `${type} needs student-friendly digital growth support.`
      }
    });

    clients.push(profile);
  }

  const partnerSeed = [
    ["Biryani Bowl", "Restaurant", "Hyderabad"],
    ["Campus Brew", "Cafe", "Vijayawada"],
    ["Boundary Box Cricket", "Box Cricket", "Guntur"],
    ["PixelPlay Gaming", "Gaming Zone", "Bengaluru"],
    ["QuickPrint Hub", "Printing Shop", "Chennai"],
    ["NoteNest Stationery", "Stationery", "Warangal"],
    ["FitHour Gym", "Gym", "Pune"],
    ["FoodCourt 99", "Food Court", "Delhi"]
  ] as const;

  const partners = [];

  for (const [index, partner] of partnerSeed.entries()) {
    const [businessName, category, location] = partner;
    const user = await prisma.user.create({
      data: {
        fullName: `${businessName} Partner`,
        email: `partner${index + 1}@crewlio.in`,
        phone: `94000000${String(index + 1).padStart(2, "0")}`,
        passwordHash,
        role: "PARTNER",
        status: "APPROVED"
      }
    });

    const profile = await prisma.partnerProfile.create({
      data: {
        userId: user.id,
        businessName,
        ownerName: `${businessName} Owner`,
        location,
        category,
        offerDetails: `${category} student offer for Crewlio members`,
        gstPlaceholder: `GSTIN-PLACEHOLDER-${index + 1}`,
        status: "APPROVED"
      }
    });

    partners.push(profile);
  }

  for (const [index, developer] of developers.entries()) {
    const nightClass = await prisma.nightClass.create({
      data: {
        developerId: developer.id,
        title: `Crewlio Night Lab ${index + 1}`,
        topic: developer.services[0] ?? "Practical project work",
        date: daysFromNow(index + 1),
        startTime: "21:00",
        endTime: "22:30",
        meetingLink: `https://meet.crewlio.in/night-lab-${index + 1}`,
        description: "Night session with demo, task discussion, and doubt clearing.",
        attendances: {
          create: students.slice(index * 2, index * 2 + 6).map((student, attendanceIndex) => ({
            studentId: student.id,
            attended: attendanceIndex % 2 === 0,
            joinedAt: attendanceIndex % 2 === 0 ? daysFromNow(index) : null
          }))
        }
      }
    });

    await prisma.notification.create({
      data: {
        userId: admin.id,
        title: "Night class scheduled",
        message: `${nightClass.title} has been scheduled.`,
        type: "NIGHT_CLASS"
      }
    });
  }

  const serviceTypes = ["Website Development", "Poster Design", "Video Editing", "SEO", "Content Writing"];
  const projects = [];

  for (let index = 0; index < 10; index += 1) {
    const developer = developers[index % developers.length];
    const client = clients[index % clients.length];
    const assigned = students.slice(index, index + 3).length === 3 ? students.slice(index, index + 3) : students.slice(0, 3);
    const project = await prisma.project.create({
      data: {
        title: `${client.businessName} ${serviceTypes[index % serviceTypes.length]} Project`,
        clientName: client.ownerName ?? client.businessName,
        clientContact: client.contactPhone ?? `+91 96000000${index}`,
        businessName: client.businessName,
        source: index % 2 === 0 ? "DEVELOPER_SIDE" : "PLATFORM_SIDE",
        serviceType: serviceTypes[index % serviceTypes.length],
        budget: index < 5 ? 10000 : 12000 + index * 1000,
        deadline: daysFromNow(20 + index),
        requirements: `Create practical deliverables for ${client.businessName} with student task breakdown and mentor review.`,
        referenceLinks: [`https://references.crewlio.in/project-${index + 1}`],
        developerId: developer.id,
        clientId: client.id,
        status: index < 5 ? "IN_PROGRESS" : "TASKS_CREATED",
        paymentStatus: index < 5 ? "PAID" : "PARTIAL",
        assignedStudents: {
          connect: assigned.map((student) => ({ id: student.id }))
        }
      }
    });
    projects.push(project);
  }

  const tasks = [];

  for (const [projectIndex, project] of projects.entries()) {
    const developer = developers[projectIndex % developers.length];
    const taskStudents = students.slice(projectIndex, projectIndex + 3).length === 3 ? students.slice(projectIndex, projectIndex + 3) : students.slice(0, 3);

    for (let taskIndex = 0; taskIndex < 3; taskIndex += 1) {
      const student = taskStudents[taskIndex];
      const status = projectIndex < 3 && taskIndex === 0 ? "APPROVED" : taskIndex === 1 ? "SUBMITTED" : "ASSIGNED";
      const task = await prisma.projectTask.create({
        data: {
          projectId: project.id,
          assignedDeveloperId: developer.id,
          assignedStudentId: student.id,
          title: `${project.serviceType} task ${taskIndex + 1}`,
          description: `Complete a scoped ${project.serviceType} deliverable for ${project.businessName}.`,
          skillType: project.serviceType,
          deadline: daysFromNow(7 + taskIndex),
          pointsReward: status === "APPROVED" ? 100 : 40,
          cashRewardAmount: status === "APPROVED" ? 500 : 0,
          status,
          submissionLink: status !== "ASSIGNED" ? `https://submissions.crewlio.in/task-${projectIndex + 1}-${taskIndex + 1}` : null,
          submissionNotes: status !== "ASSIGNED" ? "First submission shared for mentor review." : null,
          reviewFeedback: status === "APPROVED" ? "Approved after final corrections. Portfolio eligible." : null,
          isPortfolioEligible: status === "APPROVED",
          approvalDate: status === "APPROVED" ? daysFromNow(-1) : null
        }
      });

      if (status !== "ASSIGNED") {
        await prisma.taskSubmission.create({
          data: {
            taskId: task.id,
            studentId: student.id,
            submissionLink: `https://submissions.crewlio.in/task-${projectIndex + 1}-${taskIndex + 1}`,
            notes: "Shared proof link and notes."
          }
        });
      }

      if (status === "APPROVED") {
        await prisma.taskReview.create({
          data: {
            taskId: task.id,
            developerId: developer.id,
            status: "APPROVED",
            feedback: "Good client-ready work after mentor corrections.",
            pointsAwarded: 100,
            cashAwarded: 500,
            portfolioEligible: true
          }
        });

        const portfolio = await prisma.portfolio.findUnique({ where: { studentId: student.id } });
        if (portfolio) {
          await prisma.portfolioItem.create({
            data: {
              portfolioId: portfolio.id,
              taskId: task.id,
              title: task.title,
              description: "Verified client project contribution completed through Crewlio.",
              itemType: "REAL_CLIENT_TASK",
              projectName: project.title,
              skillTags: [project.serviceType],
              verifiedBadge: true,
              proofLink: task.submissionLink
            }
          });
        }
      }

      tasks.push(task);
    }
  }

  for (const [index, student] of students.entries()) {
    await prisma.studentWeeklyReport.create({
      data: {
        studentId: student.id,
        weekStartDate: daysFromNow(-6),
        weekEndDate: daysFromNow(0),
        learned: "Learned practical client communication, task planning, and deliverable improvement.",
        assignedTask: "Worked on one Crewlio project task.",
        completedTask: index % 2 === 0 ? "Completed draft and submitted proof." : "Completed partial work and listed blockers.",
        problems: index % 3 === 0 ? "Needed help with responsive layout." : "No major blocker.",
        hoursWorked: 6 + (index % 5),
        portfolioUpdated: index % 2 === 0,
        proofLink: `https://reports.crewlio.in/student-${index + 1}`,
        nextWeekGoal: "Finish corrections and update portfolio.",
        aiSummary: "Student progressed on practical task work and has a clear next goal.",
        status: "SUBMITTED"
      }
    });
  }

  for (const [index, developer] of developers.entries()) {
    await prisma.developerWeeklyReport.create({
      data: {
        developerId: developer.id,
        weekStartDate: daysFromNow(-6),
        weekEndDate: daysFromNow(0),
        topicsTaught: `Taught ${developer.services.join(", ")} with practical demo.`,
        studentsAttended: 8 + index,
        tasksAssigned: 6,
        tasksCompleted: 3,
        bestPerformingStudents: students.slice(index, index + 2).map((student) => student.id),
        studentsNeedingImprovement: students.slice(index + 2, index + 4).map((student) => student.id),
        clientProjectProgress: "Client project tasks are moving through review and correction.",
        nextWeekTeachingPlan: "Focus on corrections, final polish, and portfolio writeups.",
        aiSummary: "Mentor covered practical delivery and identified students needing support.",
        status: "SUBMITTED"
      }
    });
  }

  const couponTitles = [
    "10 percent off biryani combo",
    "Free cold coffee upgrade",
    "Box cricket weekday discount",
    "Gaming hour bonus",
    "Resume print bundle",
    "Notebook combo offer",
    "Student gym day pass",
    "Food court meal coupon",
    "Cafe study table discount",
    "Poster printing offer",
    "Protein shake reward",
    "Event entry discount",
    "Lunch bowl reward",
    "Mock interview print pack",
    "Evening snacks combo"
  ];

  const coupons = [];

  for (let index = 0; index < couponTitles.length; index += 1) {
    const partner = partners[index % partners.length];
    const coupon = await prisma.coupon.create({
      data: {
        partnerId: partner.id,
        title: couponTitles[index],
        category: partner.category,
        discountType: index % 2 === 0 ? "PERCENTAGE" : "AMOUNT",
        discountValue: index % 2 === 0 ? 10 + (index % 3) * 5 : 50 + index * 5,
        minBillAmount: 199,
        requiredPoints: 80 + index * 10,
        expiryDate: daysFromNow(30 + index),
        usageLimit: 100,
        status: "ACTIVE",
        redemptionCode: `CREWLIO${index + 1}`,
        qrCodePlaceholder: `QR-CREWLIO-${index + 1}`
      }
    });
    coupons.push(coupon);
  }

  for (let index = 0; index < 5; index += 1) {
    const student = students[index];
    const coupon = coupons[index];
    const code = `CRW-SEED-${index + 1}`;
    const studentCoupon = await prisma.studentCoupon.create({
      data: {
        studentId: student.id,
        couponId: coupon.id,
        code,
        status: "REDEEMED",
        redeemedAt: daysFromNow(-index),
        expiresAt: coupon.expiryDate
      }
    });

    await prisma.couponRedemption.create({
      data: {
        studentCouponId: studentCoupon.id,
        couponId: coupon.id,
        studentId: student.id,
        partnerId: coupon.partnerId,
        code,
        verifiedBy: partners[index % partners.length].userId,
        billAmount: 300 + index * 50,
        pointsSpent: coupon.requiredPoints,
        notes: "Seed redemption verified by partner."
      }
    });

    await prisma.coupon.update({
      where: { id: coupon.id },
      data: { redeemedCount: { increment: 1 } }
    });
  }

  for (let index = 0; index < 5; index += 1) {
    const project = projects[index];
    const split = paymentSplit(10000);
    const payment = await prisma.payment.create({
      data: {
        projectId: project.id,
        clientId: project.clientId,
        developerId: project.developerId,
        totalAmount: split.totalAmount,
        developerShare: split.developerShare,
        studentCashShare: split.studentCashShare,
        rewardPoolAmount: split.rewardPoolAmount,
        platformCommission: split.platformCommission,
        paymentStatus: "PAID",
        releaseStatus: index < 3 ? "RELEASED" : "PAID",
        paymentDate: daysFromNow(-index)
      }
    });

    await prisma.commission.create({
      data: {
        paymentId: payment.id,
        amount: split.platformCommission,
        rate: 15
      }
    });
  }

  await prisma.notification.createMany({
    data: [
      {
        userId: admin.id,
        title: "Seed data ready",
        message: "Crewlio MVP seed data has been loaded.",
        type: "SYSTEM"
      },
      {
        userId: (await prisma.user.findUniqueOrThrow({ where: { email: "student1@crewlio.in" } })).id,
        title: "Sunday report reminder",
        message: "Submit your weekly report before Sunday night.",
        type: "SUNDAY_REPORT_REMINDER"
      },
      {
        userId: (await prisma.user.findUniqueOrThrow({ where: { email: "developer1@crewlio.in" } })).id,
        title: "Pending review",
        message: "You have student submissions waiting for review.",
        type: "TASK_REVIEW"
      }
    ]
  });

  await prisma.complaint.createMany({
    data: [
      {
        userId: admin.id,
        subject: "Payment release clarification",
        description: "Student requested clarity about payment release after client approval.",
        status: "IN_REVIEW"
      },
      {
        userId: admin.id,
        subject: "Coupon verification delay",
        description: "Partner needs support verifying a generated student coupon code.",
        status: "OPEN"
      }
    ]
  });

  await prisma.aIRequestLog.createMany({
    data: [
      {
        userId: admin.id,
        feature: "portfolio-description",
        prompt: "I made home page for restaurant website using html css.",
        response: "Designed a responsive restaurant website home page using HTML and CSS with menu, hero, and contact sections.",
        provider: "mock",
        usedMock: true
      },
      {
        userId: admin.id,
        feature: "project-breakdown",
        prompt: "Restaurant wants a website and social posters.",
        response: "Break into requirements, wireframe, home page, menu section, poster copy, design draft, review, and final handoff.",
        provider: "mock",
        usedMock: true
      }
    ]
  });

  console.log("Crewlio seed data loaded.");
  console.log("Password for all seed users:", password);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
