namespace Exercise;

public static class Solution
{
    // Перед решением нажмите Ctrl+Alt+R или «Начать запись» внизу окна VS Code.
    // После решения нажмите сочетание ещё раз или щёлкните по счётчику правок и сохраните сессию.
    // Задача: верните длину самого длинного непрерывного строго возрастающего участка.
    // Пример: для пустого массива ответ равен 0, для [1, 2, 2, 3] ответ — 2.
    public static int LongestIncreasingRun(int[] values)
    {
            if (values.Length == 0)
            {
                return 0;
            }

            int current = 1;
            int longest = 1;

            for (int i = 1; i < values.Length; i++)
            {
                if (values[i] > values[i - 1])
                {
                    current++;
                    longest = Math.Max(longest, current);
                }
                else
                {
                    current = 1;
                }
            }

            return longest;
    }
}