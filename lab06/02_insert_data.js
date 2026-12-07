db = db.getSiblingDB("library");

db.authors.insertMany([
    {
        name: "Тарас Шевченко",
        birth_year: 1814,
        death_year: 1861,
        nationality: "український",
        genres: ["поезія", "романтизм"],
        birthplace: { country: "Україна", village: "Моринці" }
    },
    {
        name: "Леся Українка",
        birth_year: 1871,
        death_year: 1913,
        nationality: "український",
        genres: ["драма", "поезія"]
    },
    {
        name: "Іван Франко",
        birth_year: 1856,
        death_year: 1916,
        nationality: "український",
        genres: ["роман", "поезія"]
    },
    {
        name: "Михайло Коцюбинський",
        birth_year: 1864,
        death_year: 1913,
        nationality: "український",
        genres: ["повість", "модернізм"]
    },
    {
        name: "Панас Мирний",
        birth_year: 1849,
        death_year: 1920,
        nationality: "український",
        genres: ["роман", "реалізм"]
    },
    {
        name: "Григорій Квітка-Основ'яненко",
        birth_year: 1778,
        death_year: 1843,
        nationality: "український",
        genres: ["повість", "сентименталізм"]
    },
    {
        name: "Василь Стефаник",
        birth_year: 1871,
        death_year: 1936,
        nationality: "український",
        genres: ["новела", "реалізм"]
    },
    {
        name: "Іван Багряний",
        birth_year: 1906,
        death_year: 1963,
        nationality: "український",
        genres: ["роман", "пригоди"]
    },
    {
        name: "Ольга Кобилянська",
        birth_year: 1863,
        death_year: 1942,
        nationality: "український",
        genres: ["повість", "модернізм"]
    },
    {
        name: "Ліна Костенко",
        birth_year: 1930,
        nationality: "український",
        genres: ["поезія", "історична проза"]
    }
]);

db.authors.countDocuments();