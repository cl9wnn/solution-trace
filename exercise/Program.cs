using Exercise;

(int[] Values, int Expected)[] cases =
[
    ([], 0),
    ([7], 1),
    ([1, 2, 2, 3], 2),
    ([5, 6, 1, 2, 3], 3),
    ([4, 3, 2, 1], 1),
    ([2, 2, 2], 1),
    ([-4, -2, -1, -5], 3),
    ([1, 4, 2, 5, 3, 6], 2),
];

int passed = 0;
foreach (var (values, expected) in cases)
{
    var input = $"[{string.Join(", ", values)}]";
    try
    {
        var actual = Solution.LongestIncreasingRun(values);
        if (actual == expected)
        {
            passed++;
            Console.WriteLine($"OK  {input} → {actual}");
        }
        else
        {
            Console.WriteLine($"FAIL  {input} → {actual} (ожидается {expected})");
        }
    }
    catch (NotImplementedException)
    {
        Console.WriteLine("Реализуйте метод LongestIncreasingRun в файле Solution.cs и повторите запуск.");
        return 1;
    }
    catch (Exception error)
    {
        Console.WriteLine($"FAIL  {input} → {error.GetType().Name} (ожидается {expected})");
    }
}

Console.WriteLine($"Пройдено проверок: {passed}/{cases.Length}");
return passed == cases.Length ? 0 : 1;
