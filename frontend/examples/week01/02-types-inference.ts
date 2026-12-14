const reviews = [
    {
        id: 1,
        title: "친구와 함께한 점심",
        rating: 5,
        emotions: ["행복", "즐거움"]
    },
    {
        id: 2,
        title: "저녁 산책",
        rating: 4,
        emotions: ["편안", "평온"]
    },
    {
        id: 3,
        title: "도서관 공부",
        rating: 3,
        emotions: ["피곤", "뿌듯"]
    }
];

//객체에서 title만 추출해 새로운 문자열 배열을 만든다.
const reviewTitles = reviews.map(review => review.title);

//4점 이상인 리뷰 객체만 포함하는 새 배열을 반환
const highRatedReviews = reviews.filter(
    review => review.rating >= 4
);

const totalRating = reviews.reduce(
    (sum,review) => sum + review.rating, 0
);

const averageRating = reviews.length === 0 ? null : totalRating / reviews.length;
const emotion = "평온";
const hasEmotion = reviews.some(review => review.emotions.includes(emotion));

console.log("제목:", reviewTitles);
console.log("4점 이상:", highRatedReviews);
console.log("별점 합계:", totalRating);
console.log("평균:", averageRating ?? "리뷰 없음");
console.log(emotion, "태그 포함:", hasEmotion);

export {};
