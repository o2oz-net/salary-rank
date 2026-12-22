import { ConfirmDialog } from '@toss/tds-mobile';

type Props = {
  open: boolean;
  onStay: () => void;
  onLeave: () => void;
};

/** 홈에서 뒤로가기 시 미니앱 종료 확인 */
export function ExitConfirmDialog({ open, onStay, onLeave }: Props) {
  return (
    <ConfirmDialog
      open={open}
      title="연봉 등수를 종료할까요?"
      description="결과는 이 기기에 저장돼 있어요. 언제든 다시 확인할 수 있어요."
      closeOnDimmerClick
      closeOnBackEvent
      onClose={onStay}
      cancelButton={
        <ConfirmDialog.CancelButton type="button" onClick={onStay}>
          계속 볼게요
        </ConfirmDialog.CancelButton>
      }
      confirmButton={
        <ConfirmDialog.ConfirmButton type="button" color="danger" onClick={onLeave}>
          종료하기
        </ConfirmDialog.ConfirmButton>
      }
    />
  );
}
