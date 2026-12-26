import Confetti from '../../components/Confetti';
import { useModal } from '../../components/Sheet';
import { formatThaiDateTime } from '../../lib/format';

/** Full-screen 4/4 right after the internship is confirmed. */
export default function ConfirmedScreen({ at, onClose }) {
  const ref = useModal();
  return (
    <dialog ref={ref} aria-labelledby="confirmed-title" onCancel={(e) => { e.preventDefault(); onClose(); }} className="full on-brand bg-brand text-white">
      <div className="enter wrap flex min-h-full flex-col justify-end pt-20 pb-[calc(env(safe-area-inset-bottom)+32px)] md:justify-center">
        <div className="num grow-in self-start text-[150px] md:text-[240px]">4/4</div>
        <h2 id="confirmed-title" className="mt-8 text-[34px] leading-tight font-semibold md:text-[48px]">ยินดีด้วย ได้ที่ฝึกงานแล้ว</h2>
        <p className="mt-2 text-lg">ครบทุกขั้นตอน{at && ` บันทึกเมื่อ ${formatThaiDateTime(at)}`}</p>
        <button type="button" data-autofocus className="btn btn-white mt-10 min-h-14 text-lg md:self-start md:px-10" onClick={onClose}>กลับหน้าหลัก</button>
      </div>
      <Confetti />
    </dialog>
  );
}
