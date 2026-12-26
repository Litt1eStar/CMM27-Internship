/** Thai messages for API error codes. Unknown codes fall back to a generic message. */
const MESSAGES = {
  PREREQ_NOT_MET: 'ต้องทำ Resume และ Portfolio ให้ครบก่อนจึงจะยื่นได้',
  INVALID_TRANSITION: 'ต้องยื่นสมัครก่อนจึงจะยืนยันที่ฝึกงานได้',
  ALREADY_DONE: 'รายการนี้ทำเสร็จไปแล้ว',
  FORWARD_ONLY: 'สถานะย้อนกลับไม่ได้',
  DUPLICATE_NAME: 'มีบริษัทชื่อนี้ในระบบแล้ว',
  DUPLICATE: 'มีรหัสนักศึกษานี้ในรายชื่อแล้ว',
  STUDENT_NOT_FOUND: 'ไม่พบรหัสนักศึกษานี้ในรายชื่อ กรุณาติดต่ออาจารย์ที่ปรึกษา',
  ALREADY_CLAIMED: 'รหัสนักศึกษานี้ถูกผูกกับบัญชีอื่นแล้ว กรุณาติดต่ออาจารย์ที่ปรึกษา',
  DOMAIN_NOT_ALLOWED: 'กรุณาเข้าสู่ระบบด้วยอีเมล @mail.kmutt.ac.th',
  VALIDATION_ERROR: 'ข้อมูลไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง',
  EMAIL_ID_MISMATCH:
    'อีเมลของคุณไม่ตรงกับรหัสนักศึกษานี้ กรุณาตรวจสอบรหัสนักศึกษาของคุณอีกครั้ง หากรหัสถูกต้องแล้ว กรุณาติดต่อ Woody เพื่อแก้ไข',
  NOT_FOUND: 'ไม่พบข้อมูลที่ต้องการ',
  IN_USE: 'ลบไม่ได้ เพราะมีข้อมูลอื่นใช้งานอยู่',
  AUTH_UNAVAILABLE: 'ระบบเข้าสู่ระบบขัดข้องชั่วคราว ลองใหม่อีกครั้ง',
  NETWORK: 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ ลองใหม่อีกครั้ง',
};

export const SIGN_OUT_FAILED = 'ออกจากระบบไม่ได้ ตรวจสอบอินเทอร์เน็ตแล้วลองใหม่อีกครั้ง';

export const errorText = (err) => MESSAGES[err?.code] || 'เกิดข้อผิดพลาด ลองใหม่อีกครั้ง';
