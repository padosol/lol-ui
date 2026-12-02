import { useMutation, useQueryClient } from "@tanstack/react-query";
import { esportsKeys } from "./esportsKeys";

/**
 * 관리자 등록·수정·삭제. 성공하면 e스포츠 조회를 통째로 무효화한다(esportsKeys 주석 참고).
 * 거부 사유는 호출부가 `getApiErrorMessage(mutation.error)` 로 그대로 보여준다.
 */
export function useEsportsAdminMutation<TVariables, TResult = unknown>(
  mutationFn: (variables: TVariables) => Promise<TResult>
) {
  const queryClient = useQueryClient();
  return useMutation<TResult, Error, TVariables>({
    mutationFn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: esportsKeys.all }),
  });
}
