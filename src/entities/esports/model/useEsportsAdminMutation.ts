import { useMutation, useQueryClient } from "@tanstack/react-query";
import { esportsKeys } from "./esportsKeys";

/**
 * 관리자 등록·수정·삭제. 끝나면(실패해도) e스포츠 조회를 통째로 무효화한다(esportsKeys 주석 참고) —
 * 여러 번 보내는 동작이 중간에 실패하면 앞 단계는 이미 반영됐으므로 화면을 실제 상태로 다시 받아야 한다.
 * 거부 사유는 호출부가 `getApiErrorMessage(mutation.error)` 로 그대로 보여준다.
 * mutationKey 를 주면 같은 키의 진행 여부를 `useIsMutating` 으로 볼 수 있다.
 */
export function useEsportsAdminMutation<TVariables, TResult = unknown>(
  mutationFn: (variables: TVariables) => Promise<TResult>,
  mutationKey?: readonly unknown[]
) {
  const queryClient = useQueryClient();
  return useMutation<TResult, Error, TVariables>({
    mutationKey,
    mutationFn,
    onSettled: () => queryClient.invalidateQueries({ queryKey: esportsKeys.all }),
  });
}
