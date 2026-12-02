import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import clientPromise from "@/lib/mongodb";

// POST /api/accounts/reset-streaks - Reset chuỗi thắng/thua cao nhất về 0 trong 1 request
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const { accountId, toolName } = body;

    const client = await clientPromise;
    const db = client.db();

    // 1. Reset 1 tool cụ thể trong account
    if (accountId && toolName) {
      const result = await db.collection("accounts").updateOne(
        { _id: new ObjectId(accountId), "tools.toolName": toolName },
        {
          $set: {
            "tools.$.chuoiThangLienTiepCaoNhat": 0,
            "tools.$.chuoiThuaLienTiepCaoNhat": 0,
            updatedAt: new Date(),
          },
        }
      );
      return NextResponse.json({
        success: true,
        modifiedCount: result.modifiedCount,
        message: `Đã reset chuỗi cho tool ${toolName}`,
      });
    }

    // 2. Reset toàn bộ tool của 1 account trong 1 query ($[])
    if (accountId) {
      const result = await db.collection("accounts").updateOne(
        { _id: new ObjectId(accountId) },
        {
          $set: {
            "tools.$[].chuoiThangLienTiepCaoNhat": 0,
            "tools.$[].chuoiThuaLienTiepCaoNhat": 0,
            updatedAt: new Date(),
          },
        }
      );
      return NextResponse.json({
        success: true,
        modifiedCount: result.modifiedCount,
        message: "Đã reset chuỗi cho toàn bộ tool của tài khoản",
      });
    }

    // 3. Reset toàn bộ tool của tất cả accounts
    const result = await db.collection("accounts").updateMany(
      {},
      {
        $set: {
          "tools.$[].chuoiThangLienTiepCaoNhat": 0,
          "tools.$[].chuoiThuaLienTiepCaoNhat": 0,
          updatedAt: new Date(),
        },
      }
    );

    return NextResponse.json({
      success: true,
      modifiedCount: result.modifiedCount,
      message: "Đã reset chuỗi cho tất cả tài khoản",
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
