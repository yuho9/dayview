//서비스명을 문자열로 정의
const serviceName: string = "DAYVIEW";

//리뷰 제목 타입 제한
const reviewTitle: string = "친구와 함께한 점심";

//별점을 숫자로 정의
const rating: number = 5;

//공개 여부를 참/거짓으로 표현
const isPublic: boolean = false;

//별점 데이터를 화면에 표시할 수 있는 문자열로 반환하는 함수
function formatRating(value: number):string{
    return `${value}/5`;
}

console.log(serviceName);
console.log(`제목: ${reviewTitle}`);
console.log(`별점: ${formatRating(rating)}`);
console.log(`공개 여부: ${isPublic?"공개":"비공개"}`);

//타입 오류 발생
//console.log(formatRating("5"));

export {};
